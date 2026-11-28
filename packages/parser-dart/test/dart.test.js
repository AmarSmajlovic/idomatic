import { describe, it, expect } from "vitest";
import { execFileSync } from "child_process";
import fs from "fs";
import os from "os";
import path from "path";
import parseDart, { processDart } from "../index.js";

const fixture = (name) =>
  fs.readFileSync(path.join(import.meta.dirname, "fixtures", name), "utf-8");

const config = { prefix: "", idStrategy: "semantic" };

const hasFlutter = (() => {
  try {
    execFileSync("flutter", ["--version"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
})();

const build = (body, extra = "") => `import 'package:flutter/material.dart';

class Page extends StatelessWidget {
  const Page({super.key});

  @override
  Widget build(BuildContext context) {
    return ${body};
  }
${extra}}
`;

describe("login_page.dart", () => {
  const input = fixture("login_page.dart");
  const expected = fixture("login_page.expected.dart");

  it("matches the expected output", async () => {
    expect(await processDart(input, config)).toBe(expected);
  });

  it("changes nothing on a second run", async () => {
    expect(await processDart(expected, config)).toBe(expected);
  });

  // The real check: Flutter analyzes the output, and a widget test finds
  // every key exactly once (no "Duplicate keys found").
  it.runIf(hasFlutter)("passes flutter analyze and a widget test", () => {
    const app = path.join(import.meta.dirname, "flutter_app");
    fs.mkdirSync(path.join(app, "lib"), { recursive: true });
    fs.writeFileSync(path.join(app, "lib", "login_page.dart"), expected);
    const run = (args) => execFileSync("flutter", args, { cwd: app, stdio: "pipe" }).toString();
    run(["pub", "get", "--offline"]);
    const analysis = run(["analyze", "--no-fatal-infos", "lib"]);
    expect(analysis).not.toMatch(/error •|warning •/);
    expect(run(["test"])).toContain("All tests passed");
  }, 180_000);
});

describe("Flutter rules", () => {
  it("never keys widgets that one line repeats", async () => {
    const out = await processDart(fixture("login_page.dart"), config);
    expect(out).toContain("for (final item in items) Text(item),");
    expect(out).toContain("...items.map((item) => ListTile(title: Text(item))),");
    expect(out).toContain("itemBuilder: (context, i) => ListTile(title: Text(items[i])),");
  });

  it("only keys widgets in build, not in helpers that may run twice", async () => {
    const out = await processDart(fixture("login_page.dart"), config);
    expect(out).toContain("return ListTile(title: Text(label));");
  });

  it("keys a control once, not its label", async () => {
    const out = await processDart(fixture("login_page.dart"), config);
    expect(out).toContain("key: const Key('elevatedbutton-log-in'),\n            onPressed: _login,\n            child: const Text('Log in'),");
    expect(out).toContain("icon: const Icon(Icons.delete_outline)),");
  });

  it("keeps an existing key and drops const inside const", async () => {
    const out = await processDart(fixture("login_page.dart"), config);
    expect(out).toContain("key: const Key('submit'),\n            onPressed: _login,\n            child: const Text('Submit'),");
    expect(out).toContain("const Row(children: [Icon(Icons.lock, key: Key('icon-lock')), Text('Secure', key: Key('text-secure'))]),");
  });

  it("names from text, labelText, controller, tooltip, icon and asset", async () => {
    const out = await processDart(fixture("login_page.dart"), config);
    for (const id of [
      "text-hi-dobro-dosli", // fixed text of 'Hi $name, dobro došli', accents folded
      "textfield-email", // labelText
      "textfield-email-2", // _emailController
      "switchlisttile-remember-me", // title: Text(...)
      "iconbutton-settings", // tooltip wins over the icon
      "iconbutton-delete-outline", // Icons.delete_outline
      "image-logo", // assets/images/logo.png
    ]) {
      expect(out).toContain(`Key('${id}')`);
    }
  });

  it("keys widgets in builder closures, dialogs included", async () => {
    const src = build(
      `ElevatedButton(
      onPressed: () => showDialog(
        context: context,
        builder: (_) => const AlertDialog(content: Text('Saved')),
      ),
      child: const Text('Save'),
    )`
    );
    const out = await processDart(src, config);
    expect(out).toContain("key: const Key('elevatedbutton-save'),");
    expect(out).toContain("const AlertDialog(content: Text('Saved', key: Key('text-saved')))");
  });

  it("skips List.generate and SliverChildBuilderDelegate", async () => {
    const src = build(
      `Column(children: [
      ...List.generate(3, (i) => Text('Row')),
      SizedBox(child: CustomScrollView(slivers: [
        SliverList(delegate: SliverChildBuilderDelegate((c, i) => const Text('Item'))),
      ])),
    ])`
    );
    const out = await processDart(src, config);
    expect(out).not.toContain("Key(");
  });

  it("appends after positional arguments and a trailing comma", async () => {
    const src = build(
      `Column(children: [
      Text(
        'Multi',
      ),
      Text('One'),
      const Icon(Icons.add),
    ])`
    );
    const out = await processDart(src, config);
    expect(out).toContain("Text(\n        'Multi',\n        key: const Key('text-multi'),\n      ),");
    expect(out).toContain("Text('One', key: const Key('text-one')),");
    expect(out).toContain("const Icon(Icons.add, key: Key('icon-add')),");
  });

  it("applies prefix, excludeTags and includeTags", async () => {
    const src = build(`Column(children: [Text('Title'), ElevatedButton(onPressed: null, child: Text('Go')), ProfileCard(name: 'x')])`);
    const out = await processDart(src, {
      ...config,
      prefix: "app-",
      excludeTags: ["Text"],
      includeTags: ["ProfileCard"],
    });
    expect(out).toContain("Text('Title')");
    expect(out).toContain("Key('app-elevatedbutton-go')");
    expect(out).toContain("ProfileCard(key: const Key('app-profilecard'), name: 'x')");
  });

  it("parses the same file the same way every time", async () => {
    const src = fixture("login_page.dart");
    const runs = [];
    for (let i = 0; i < 3; i++) {
      runs.push(await processDart(src, config));
      await processDart("var s = r'''raw''' ; /* /* nested */ */", config);
    }
    expect(new Set(runs).size).toBe(1);
  });
});

describe("parseDart", () => {
  it("reports changes in --dry without writing, then writes", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "idomatic-dart-"));
    const file = path.join(dir, "login_page.dart");
    const input = fixture("login_page.dart");
    fs.writeFileSync(file, input);

    expect(await parseDart(file, config, true)).toBe(true);
    expect(fs.readFileSync(file, "utf-8")).toBe(input);
    expect(await parseDart(file, config, false)).toBe(true);
    expect(fs.readFileSync(file, "utf-8")).toBe(fixture("login_page.expected.dart"));
    expect(await parseDart(file, config, false)).toBe(false);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it("skips generated files", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "idomatic-dart-"));
    const file = path.join(dir, "page.g.dart");
    fs.writeFileSync(file, build("Text('Generated')"));
    expect(await parseDart(file, config, false)).toBe(false);
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
