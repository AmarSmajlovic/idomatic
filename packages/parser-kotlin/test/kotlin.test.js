import { describe, it, expect } from "vitest";
import { execFileSync } from "child_process";
import fs from "fs";
import os from "os";
import path from "path";
import parseKotlin, { processKotlin } from "../index.js";

const fixture = (name) =>
  fs.readFileSync(path.join(import.meta.dirname, "fixtures", name), "utf-8");

const config = { prefix: "", idStrategy: "semantic" };

const hasGradle = (() => {
  try {
    execFileSync("gradle", ["--version"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
})();

const screen = (body, imports = "") => `package com.example

import androidx.compose.material3.Button
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
${imports}
@Composable
fun Screen() {
    ${body}
}
`;

describe("LoginScreen.kt", () => {
  const input = fixture("LoginScreen.kt");
  const expected = fixture("LoginScreen.expected.kt");

  it("matches the expected output", async () => {
    expect(await processKotlin(input, config)).toBe(expected);
  });

  it("changes nothing on a second run", async () => {
    expect(await processKotlin(expected, config)).toBe(expected);
  });

  // The real check: the output compiles and a Compose UI test finds every
  // tag (test/compose_app, Compose for Desktop). Needs Gradle and a JDK.
  it.runIf(hasGradle)("compiles and passes a Compose UI test", () => {
    const app = path.join(import.meta.dirname, "compose_app");
    const target = path.join(app, "src/main/kotlin/LoginScreen.kt");
    fs.mkdirSync(path.dirname(target), { recursive: true });
    // Desktop has no Android preview annotation; the app defines its own.
    fs.writeFileSync(target, expected.replace("import androidx.compose.ui.tooling.preview.Preview\n", ""));
    execFileSync("gradle", ["test", "--quiet"], { cwd: app, stdio: "pipe" });
  }, 600_000);
});

describe("Compose rules", () => {
  it("adds modifier = Modifier.testTag(...) when there is no modifier", async () => {
    const out = await processKotlin(fixture("LoginScreen.kt"), config);
    expect(out).toContain('Text("Sign in", modifier = Modifier.testTag("text-sign-in"))');
    expect(out).toContain(
      'label = { Text("Email") },\n            modifier = Modifier.testTag("textfield-email"),\n        )'
    );
  });

  it("appends .testTag to an existing modifier, named or positional", async () => {
    const out = await processKotlin(fixture("LoginScreen.kt"), config);
    expect(out).toContain('modifier = Modifier.fillMaxWidth().padding(top = 8.dp).testTag("button-log-in")');
    expect(out).toContain('Text("Footer", Modifier.padding(4.dp).testTag("text-footer"))');
  });

  it("tags a control once, not its content", async () => {
    const out = await processKotlin(fixture("LoginScreen.kt"), config);
    expect(out).toContain(') {\n            Text("Log in")\n        }');
    expect(out).toContain('Icon(Icons.Filled.Delete, contentDescription = "Delete account")');
    expect(out).toContain('label = { Text("Email") }');
  });

  it("keeps existing tags and skips previews and plain functions", async () => {
    const out = await processKotlin(fixture("LoginScreen.kt"), config);
    expect(out).toContain('Button(onClick = {}, modifier = Modifier.testTag("submit")) { Text("Submit") }');
    expect(out).toContain('    Text("Preview only")\n');
    expect(out).toContain('fun notComposable(): String = "Text(\\"x\\")"');
  });

  it("names from contentDescription, text, label, state and icon", async () => {
    const out = await processKotlin(fixture("LoginScreen.kt"), config);
    for (const tag of [
      "text-hi-dobro-dosli", // "Hi $name, dobro došli"
      "textfield-email", // label = { Text("Email") }
      "outlinedtextfield-password", // value = password
      "checkbox-remember", // checked = remember
      "iconbutton-delete-account", // the Icon's contentDescription
    ]) {
      expect(out).toContain(`testTag("${tag}")`);
    }
    const icon = await processKotlin(
      screen("Icon(Icons.Default.Add, contentDescription = null)", "import androidx.compose.material3.Icon\n"),
      config
    );
    expect(icon).toContain('testTag("icon-add")');
  });

  it("adds the Modifier and testTag imports in sorted order", async () => {
    const out = await processKotlin(screen('Text("Hello")'), config);
    expect(out).toContain(`import androidx.compose.material3.Button
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
`);
  });

  it("adds imports to a file that has none", async () => {
    const src = '@Composable\nfun A() {\n    Text("Hi")\n}\n';
    expect(await processKotlin(src, config)).toBe(
      'import androidx.compose.ui.Modifier\nimport androidx.compose.ui.platform.testTag\n\n@Composable\nfun A() {\n    Text("Hi", modifier = Modifier.testTag("text-hi"))\n}\n'
    );
    const withPackage = await processKotlin("package a\n\n" + src, config);
    expect(withPackage).toMatch(/^package a\n\nimport androidx.compose.ui.Modifier\nimport androidx.compose.ui.platform.testTag\n\n@Composable/);
  });

  it("only adds the testTag import when Modifier is already used", async () => {
    const out = await processKotlin(
      screen('Text("Hi", modifier = Modifier.padding(4.dp))', "import androidx.compose.ui.Modifier\n"),
      config
    );
    expect(out).toContain('modifier = Modifier.padding(4.dp).testTag("text-hi")');
    expect(out.match(/import androidx.compose.ui.Modifier/g)).toHaveLength(1);
    expect(out).toContain("import androidx.compose.ui.platform.testTag");
  });

  it("respects wildcard imports", async () => {
    const out = await processKotlin(
      screen('Text("Hi")', "import androidx.compose.ui.*\nimport androidx.compose.ui.platform.*\n"),
      config
    );
    expect(out).not.toContain("import androidx.compose.ui.Modifier");
    expect(out).not.toContain("import androidx.compose.ui.platform.testTag");
  });

  it("leaves a modifier it can't extend alone", async () => {
    const src = screen('Text("Hi", modifier = if (big) Modifier.padding(8.dp) else Modifier)');
    expect(await processKotlin(src, config)).toBe(src);
  });

  it("leaves files without composables alone", async () => {
    const src = 'package x\n\nfun Text(s: String) = s\nval t = Text("not compose")\n';
    expect(await processKotlin(src, config)).toBe(src);
  });

  it("applies prefix, excludeTags and includeTags", async () => {
    const src = screen('Text("Title")\n    Button(onClick = {}) { Text("Go") }\n    ProfileCard(name = "x")');
    const out = await processKotlin(src, {
      ...config,
      prefix: "app-",
      excludeTags: ["Text"],
      includeTags: ["ProfileCard"],
    });
    expect(out).toContain('Text("Title")\n');
    expect(out).toContain('testTag("app-button-go")');
    expect(out).toContain('ProfileCard(name = "x", modifier = Modifier.testTag("app-profilecard"))');
  });
});

describe("parseKotlin", () => {
  it("reports changes in --dry without writing, then writes", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "idomatic-kotlin-"));
    const file = path.join(dir, "LoginScreen.kt");
    const input = fixture("LoginScreen.kt");
    fs.writeFileSync(file, input);

    expect(await parseKotlin(file, config, true)).toBe(true);
    expect(fs.readFileSync(file, "utf-8")).toBe(input);
    expect(await parseKotlin(file, config, false)).toBe(true);
    expect(fs.readFileSync(file, "utf-8")).toBe(fixture("LoginScreen.expected.kt"));
    expect(await parseKotlin(file, config, false)).toBe(false);
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
