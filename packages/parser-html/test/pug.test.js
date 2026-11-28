import { describe, it, expect, beforeEach, afterEach } from "vitest";
import fs from "fs";
import os from "os";
import path from "path";
import parseHTML from "../index.js";

let dir;
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "idomatic-pug-"));
});
afterEach(() => {
  fs.rmSync(dir, { recursive: true, force: true });
});
async function run(content, config = { attributeName: "id", prefix: "", excludeTags: [] }) {
  const file = path.join(dir, "view.pug");
  fs.writeFileSync(file, content);
  const changed = await parseHTML(file, config, false);
  return { out: fs.readFileSync(file, "utf-8"), changed };
}

describe("Pug", () => {
  const src = `extends layout

block content
  //- <div>not an element</div>
  // header
    span inside a comment
  - const big = items.length > 3
  form.login(method="post" action="/login")
    input(name="email" placeholder="Email")
    input(
      type="password"
      name="password"
    )
    button.btn.primary(aria-label="Log in") Log in
  #main.hero
    p Welcome
  ul
    each item in items
      li: a(href=item.url title="Open")= item.name
  +card("Pricing")
  | plain text <b>not a tag</b>
  p.
    text block with
    words that look like tags
  script.
    if (a < b) document.title = "x"
  img(src="/logo.png" alt="Logo")/
`;

  it("adds ids as Pug attributes", async () => {
    const { out } = await run(src);
    expect(out).toContain('form.login(method="post" action="/login" id="form")');
    expect(out).toContain('input(name="email" placeholder="Email" id="input-email")');
    expect(out).toContain('    name="password"\n     id="input-password")');
    expect(out).toContain('button.btn.primary(aria-label="Log in" id="button-log-in") Log in');
    expect(out).toContain("#main.hero\n");
    expect(out).toContain('p(id="p") Welcome');
    expect(out).toContain('ul(id="ul")\n');
    expect(out).toContain('li(id="li"): a(href=item.url title="Open" id="a-open")= item.name');
    expect(out).toContain('img(src="/logo.png" alt="Logo" id="img-logo")/');
  });

  it("leaves comments, code, text, mixins and text blocks alone", async () => {
    const { out } = await run(src);
    expect(out).toContain("//- <div>not an element</div>");
    expect(out).toContain("    span inside a comment\n");
    expect(out).toContain("  - const big = items.length > 3\n");
    expect(out).toContain('  +card("Pricing")\n');
    expect(out).toContain("  | plain text <b>not a tag</b>\n");
    expect(out).toContain('  p(id="p-2").\n    text block with\n    words that look like tags\n');
    expect(out).toContain('  script(id="script").\n    if (a < b)');
    expect(out).toContain("extends layout\n\nblock content\n");
    expect(out).toContain("    each item in items\n");
    expect(out.match(/id="/g)).toHaveLength(11);
  });

  it("is idempotent and respects #id shorthand", async () => {
    const { out } = await run(src);
    expect((await run(out)).changed).toBe(false);
  });

  it("works with data-testid", async () => {
    const { out } = await run("button Save", { attributeName: "data-testid", prefix: "", excludeTags: [] });
    expect(out).toBe('button(data-testid="button") Save');
  });
});
