import { describe, it, expect, beforeEach, afterEach } from "vitest";
import fs from "fs";
import os from "os";
import path from "path";
import { fileURLToPath } from "url";
import parseJS from "../index.js";

const here = path.dirname(fileURLToPath(import.meta.url));
let dir;
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "idomatic-tpl-"));
});
afterEach(() => {
  fs.rmSync(dir, { recursive: true, force: true });
});
function run(name, content, config = { attributeName: "id", prefix: "", excludeTags: [] }) {
  const file = path.join(dir, name);
  fs.writeFileSync(file, content);
  const changed = parseJS(file, config, false);
  return { out: fs.readFileSync(file, "utf-8"), changed };
}

describe("Lit", () => {
  const src = `import { LitElement, html } from "lit";

export class TodoList extends LitElement {
  render() {
    const big = this.items.length > 3;
    return html\`
      <ul class=\${big ? "big" : ""}>
        \${this.items.map((i) => html\`<li title="\${i.name}">\${i.name}</li>\`)}
      </ul>
      <button aria-label="Add todo" @click=\${() => this.add(this.count > 1)}>+</button>
      <input .value=\${this.draft} ?disabled=\${this.busy} name="draft" />
    \`;
  }
}
`;

  it("tags html`` templates, including nested ones, without touching expressions", () => {
    const { out, changed } = run("todo-list.ts", src);
    expect(changed).toBe(true);
    expect(out).toContain('<ul class=${big ? "big" : ""} id="ul">');
    expect(out).toContain('html`<li title="${i.name}" id="li">${i.name}</li>`');
    expect(out).toContain('<button aria-label="Add todo" @click=${() => this.add(this.count > 1)} id="button-add-todo">');
    expect(out).toContain('<input .value=${this.draft} ?disabled=${this.busy} name="draft" id="input-draft" />');
    expect(out).toContain("const big = this.items.length > 3;");
    expect(out.match(/ id="/g)).toHaveLength(4);
    expect(run("todo-list.ts", out).changed).toBe(false);
  });

  it("ignores other tagged templates", () => {
    const src2 = 'const q = sql`SELECT <b> FROM t`; const s = css`a > b {}`;';
    expect(run("a.js", src2).changed).toBe(false);
  });
});

describe("Angular inline templates", () => {
  it("tags a template literal in @Component", () => {
    const src = `import { Component } from "@angular/core";

@Component({
  selector: "app-search",
  template: \`
    <form (ngSubmit)="search()">
      <input name="query" [(ngModel)]="q" placeholder="Search" />
      @if (results.length > 0) {
        <p>{{ results.length > 1 ? "many" : "one" }}</p>
      }
      <button aria-label="Run search">Go</button>
    </form>
  \`,
})
export class SearchComponent {
  q = "";
  results: string[] = [];
}
`;
    const { out } = run("search.component.ts", src);
    expect(out).toContain('<form (ngSubmit)="search()" id="form">');
    expect(out).toContain('<input name="query" [(ngModel)]="q" placeholder="Search" id="input-query" />');
    expect(out).toContain('<p id="p">{{ results.length > 1 ? "many" : "one" }}</p>');
    expect(out).toContain('<button aria-label="Run search" id="button-run-search">');
    expect(out).toContain("results: string[] = [];");
    expect(run("search.component.ts", out).changed).toBe(false);
  });

  it("uses single quotes inside a double-quoted template string", () => {
    const src = '@Component({ selector: "x", template: "<p class=\'a\'>Hi</p>" })\nexport class X {}\n';
    const { out } = run("x.component.ts", src);
    expect(out).toContain(`template: "<p class='a' id='p'>Hi</p>"`);
  });

  it("leaves templateUrl components alone", () => {
    const src = '@Component({ selector: "x", templateUrl: "./x.html" })\nexport class X {}\n';
    expect(run("x.component.ts", src).changed).toBe(false);
  });
});

describe("shared markup scanner", () => {
  it("stays identical to the copy in @idomatic/parser-html", () => {
    for (const [mine, theirs] of [
      ["markup/index.js", "../../parser-html/utils/index.js"],
      ["markup/mask.js", "../../parser-html/utils/mask.js"],
    ]) {
      const a = path.join(here, "..", mine);
      const b = path.join(here, theirs);
      if (!fs.existsSync(b)) continue; // only checkable inside the monorepo
      expect(fs.readFileSync(a, "utf-8")).toBe(fs.readFileSync(b, "utf-8"));
    }
  });
});
