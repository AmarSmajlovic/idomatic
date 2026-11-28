import { describe, it, expect, beforeEach, afterEach } from "vitest";
import fs from "fs";
import os from "os";
import path from "path";
import parseJS from "../index.js";

const SOLID_CONTROL_FLOW = ["For", "Index", "Show", "Switch", "Match", "Suspense", "ErrorBoundary", "Portal", "Dynamic"];
const config = { attributeName: "data-testid", prefix: "", excludeTags: SOLID_CONTROL_FLOW };

let dir;
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "idomatic-solid-"));
});
afterEach(() => {
  fs.rmSync(dir, { recursive: true, force: true });
});

describe("SolidJS components", () => {
  it("tags DOM elements and skips control-flow components", () => {
    const file = path.join(dir, "Todos.tsx");
    fs.writeFileSync(
      file,
      `import { For, Show, createSignal } from "solid-js";

export default function Todos() {
  const [todos] = createSignal<string[]>([]);
  return (
    <section class="todos">
      <Show when={todos().length} fallback={<p>Nothing yet</p>}>
        <ul>
          <For each={todos()}>{(todo) => <li>{todo}</li>}</For>
        </ul>
      </Show>
      <button onClick={() => {}}>Add todo</button>
    </section>
  );
}
`
    );
    expect(parseJS(file, config, false)).toBe(true);
    const out = fs.readFileSync(file, "utf-8");
    expect(out).toContain('<section class="todos" data-testid="section">');
    expect(out).toContain('<p data-testid="p-nothing-yet">Nothing yet</p>');
    expect(out).toContain('<li data-testid="li">');
    expect(out).toContain('data-testid="button-add-todo"');
    expect(out).toContain("<Show when={todos().length} fallback=");
    expect(out).toContain("<For each={todos()}>");
  });
});
