import { describe, it, expect } from "vitest";
import { execFileSync } from "child_process";
import fs from "fs";
import os from "os";
import path from "path";
import parseSwift, { processSwift } from "../index.js";

const fixture = (name) =>
  fs.readFileSync(path.join(import.meta.dirname, "fixtures", name), "utf-8");

const config = { prefix: "", idStrategy: "semantic" };

// Each fixture must compile before and after; that is the real test that a
// modifier only went where SwiftUI accepts it. Needs Xcode, so macOS only.
const hasSwift = (() => {
  if (process.platform !== "darwin") return false;
  try {
    execFileSync("xcrun", ["--find", "swiftc"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
})();

function typecheck(source) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "idomatic-swift-"));
  const file = path.join(dir, "View.swift");
  fs.writeFileSync(file, source);
  try {
    execFileSync("xcrun", ["swiftc", "-typecheck", "-target", "arm64-apple-macos15", file], {
      stdio: "pipe",
    });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

describe.each(["LoginView", "Tricky"])("%s.swift", (name) => {
  const input = fixture(`${name}.swift`);
  const expected = fixture(`${name}.expected.swift`);

  it("matches the expected output", async () => {
    expect(await processSwift(input, config)).toBe(expected);
  });

  it("changes nothing on a second run", async () => {
    expect(await processSwift(expected, config)).toBe(expected);
  });

  it.runIf(hasSwift)("compiles before and after", () => {
    typecheck(input);
    typecheck(expected);
  }, 60_000);
});

describe("SwiftUI rules", () => {
  it("leaves containers, custom views and type-sensitive spots alone", async () => {
    const out = await processSwift(fixture("Tricky.swift"), config);
    expect(out).toContain('Section("Profile") {\n');
    expect(out).toContain('ItemRow(name: "custom view")\n');
    expect(out).toContain('Text("A") + Text("B")\n');
    expect(out).toContain('.navigationTitle(Text("Settings"))\n');
    expect(out).toContain('func caption() -> Text {\n        Text("Caption")\n    }');
    expect(out).toContain('var footer: Text {\n        Text("Footer")\n    }');
    expect(out).toContain('Text("Old preview")\n');
    expect(out).toContain('#Preview("Settings") {\n    SettingsView()\n}');
  });

  it("tags a control once, not the views inside its label", async () => {
    const out = await processSwift(fixture("Tricky.swift"), config);
    expect(out).toContain('Text("Save")\n                    }\n                    .accessibilityIdentifier("button-save")');
    expect(out).toContain('Text("Home").tag(Tab.home)\n');
    expect(out).toContain('Label("Actions", systemImage: "ellipsis.circle")\n');
  });

  it("tags Menu items and NavigationLink destinations", async () => {
    const out = await processSwift(fixture("Tricky.swift"), config);
    expect(out).toContain('.accessibilityIdentifier("button-rename")');
    expect(out).toContain('.accessibilityIdentifier("text-detail-screen")');
    expect(out).toContain('.accessibilityIdentifier("navigationlink-open-detail")');
  });

  it("names from accessibilityLabel, title, label closure, icon and binding", async () => {
    const out = await processSwift(fixture("Tricky.swift"), config);
    for (const id of [
      "button-delete-account", // .accessibilityLabel wins over the title
      "text-hi", // fixed text of "Hi \(name)"
      "text-prijavi-se-cao", // accents folded, not dropped
      "toggle-wi-fi", // label closure
      "image-house", // systemName
      "textfield-city", // $city binding
      "slider-volume",
      "button-log-in-2", // "button-log-in" is already taken
    ]) {
      expect(out).toContain(`.accessibilityIdentifier("${id}")`);
    }
  });

  it("keeps a one-line view on one line", async () => {
    const out = await processSwift(fixture("Tricky.swift"), config);
    expect(out).toContain('var body: some View { Text(name).accessibilityIdentifier("text") }');
  });

  it("lines a modifier up with a closing brace on its own line", async () => {
    const out = await processSwift(fixture("Tricky.swift"), config);
    expect(out).toContain(
      '                    Toggle(isOn: $wifi) {\n                        Text("Wi-Fi")\n                    }\n                    .accessibilityIdentifier("toggle-wi-fi")\n'
    );
  });

  it("indents with tabs in a tab-indented file", async () => {
    const src = 'import SwiftUI\nstruct V: View {\n\tvar body: some View {\n\t\tButton("Go") {}\n\t}\n}\n';
    expect(await processSwift(src, config)).toContain(
      '\t\tButton("Go") {}\n\t\t\t.accessibilityIdentifier("button-go")\n'
    );
  });

  it("skips previews, named or not", async () => {
    const src = `import SwiftUI
struct V: View {
    var body: some View {
        Button("Go") {}
    }
}
#Preview("Dark", traits: .landscapeLeft) {
    Button("Named preview") {}
}
#Preview {
    Button("Plain preview") {}
}
`;
    const out = await processSwift(src, config);
    expect(out).toContain('.accessibilityIdentifier("button-go")');
    expect(out).not.toContain("preview\")\n        .accessibilityIdentifier");
    expect(out.match(/accessibilityIdentifier/g)).toHaveLength(1);
  });

  it("leaves code the grammar cannot read alone, and tags the rest", async () => {
    // Typed throws (Swift 6) is newer than the grammar: a parse error.
    const src = `import SwiftUI
enum LoadError: Error { case offline }
struct V: View {
    var body: some View {
        Button("Go") {}
    }
    func load() throws(LoadError) {
        Button("Inside the error") {}
    }
}
`;
    const out = await processSwift(src, config);
    expect(out).toContain('.accessibilityIdentifier("button-go")');
    expect(out).not.toContain("button-inside-the-error");
  });

  it("parses the same file the same way every time", async () => {
    // Regression: the published grammar build leaked scanner state from one
    // parse into the next (see grammar/scanner.patch).
    const src = `import SwiftUI
struct V: View {
    var body: some View {
        Button("Go") {}
    }
}
#Preview("Dark") {
    Button("Inside preview") {}
}
`;
    const runs = [];
    for (let i = 0; i < 3; i++) runs.push(await processSwift(src, config));
    expect(new Set(runs).size).toBe(1);
    expect(runs[0]).not.toContain("button-inside-preview");
  });

  it("applies prefix, excludeTags and includeTags", async () => {
    const src = `import SwiftUI
struct V: View {
    var body: some View {
        VStack {
            Text("Title")
            Button("Go") {}
            ItemRow(name: "x")
        }
    }
}
`;
    const out = await processSwift(src, {
      ...config,
      prefix: "app-",
      excludeTags: ["Text"],
      includeTags: ["ItemRow"],
    });
    expect(out).toContain('Text("Title")\n');
    expect(out).toContain('.accessibilityIdentifier("app-button-go")');
    expect(out).toContain('.accessibilityIdentifier("app-itemrow")');
  });
});

describe("parseSwift", () => {
  it("reports changes in --dry without writing, then writes", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "idomatic-swift-"));
    const file = path.join(dir, "LoginView.swift");
    const input = fixture("LoginView.swift");
    fs.writeFileSync(file, input);

    expect(await parseSwift(file, config, true)).toBe(true);
    expect(fs.readFileSync(file, "utf-8")).toBe(input);

    expect(await parseSwift(file, config, false)).toBe(true);
    expect(fs.readFileSync(file, "utf-8")).toBe(fixture("LoginView.expected.swift"));

    expect(await parseSwift(file, config, false)).toBe(false);
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
