import { describe, it, expect, beforeEach, afterEach } from "vitest";
import fs from "fs";
import os from "os";
import path from "path";
import parseHTML from "../index.js";

const config = { attributeName: "data-test", prefix: "", excludeTags: [] };
let dir;
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "idomatic-ember-"));
});
afterEach(() => {
  fs.rmSync(dir, { recursive: true, force: true });
});
async function run(name, content) {
  const file = path.join(dir, name);
  fs.writeFileSync(file, content);
  const changed = await parseHTML(file, config, false);
  return { out: fs.readFileSync(file, "utf-8"), changed };
}

describe("Ember template tags", () => {
  const src = `import Component from "@glimmer/component";
import { on } from "@ember/modifier";

const isBig = (n) => n > 3 && "<div>";

const Item = <template><li title={{@title}}>{{@title}}</li></template>;

export default class TodoList extends Component {
  <template>
    {{! <p>hidden</p> }}
    <ul class="todos">
      {{#each @todos as |todo|}}
        <Item @title={{todo.title}} />
      {{/each}}
    </ul>
    <button type="button" aria-label="Add todo" {{on "click" this.add}}>+</button>
  </template>
}
`;

  it("tags only the <template> blocks", async () => {
    const { out } = await run("todo-list.gjs", src);
    expect(out).toContain('const isBig = (n) => n > 3 && "<div>";');
    expect(out).toContain('<li title={{@title}} data-test="li">');
    expect(out).toContain('<ul class="todos" data-test="ul">');
    expect(out).toContain('<Item @title={{todo.title}} data-test="item" />');
    expect(out).toContain('{{on "click" this.add}} data-test="button-add-todo">');
    expect(out).toContain("{{! <p>hidden</p> }}");
    expect(out.match(/data-test="/g)).toHaveLength(4);
    expect((await run("todo-list.gjs", out)).changed).toBe(false);
  });

  it("keeps ids unique across template blocks in one file", async () => {
    const { out } = await run(
      "a.gts",
      "const A = <template><p>x</p></template>;\nconst B = <template><p>x</p></template>;"
    );
    expect(out).toContain('data-test="p"');
    expect(out).toContain('data-test="p-2"');
  });
});
