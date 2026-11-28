import { describe, it, expect, beforeEach, afterEach } from "vitest";
import fs from "fs";
import os from "os";
import path from "path";
import parseHTML from "../index.js";

const config = { attributeName: "data-testid", prefix: "", excludeTags: [] };

let dir;
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "idomatic-fw-"));
});
afterEach(() => {
  fs.rmSync(dir, { recursive: true, force: true });
});

async function run(name, content, cfg = config, dry = false) {
  const file = path.join(dir, name);
  fs.writeFileSync(file, content);
  const changed = await parseHTML(file, cfg, dry);
  return { out: fs.readFileSync(file, "utf-8"), changed };
}

describe("markup scanner", () => {
  it("keeps spacing before a self-closing slash", async () => {
    const { out } = await run("a.html", '<input name="email" />');
    expect(out).toBe('<input name="email" data-testid="input-email" />');
  });

  it("does not tag markup-looking text inside script or style", async () => {
    const src = '<script>if (a<b) x = "<div>";</script><p></p>';
    const { out } = await run("a.html", src);
    expect(out).toBe(
      '<script data-testid="script">if (a<b) x = "<div>";</script><p data-testid="p"></p>'
    );
  });

  it("ignores tags inside HTML comments", async () => {
    const { out } = await run("a.html", "<!-- <div></div> --><span></span>");
    expect(out).toBe('<!-- <div></div> --><span data-testid="span"></span>');
  });

  it("treats a bound attribute as an existing id", async () => {
    const { changed } = await run(
      "a.vue",
      '<template><div :data-testid="x"></div></template>'
    );
    expect(changed).toBe(false);
  });

  it("dry run reports a change without writing", async () => {
    const src = "<div></div>";
    const { out, changed } = await run("a.html", src, config, true);
    expect(changed).toBe(true);
    expect(out).toBe(src);
  });
});

describe("Svelte", () => {
  const src = `<script>
  let count = 0;
  const big = count > 1 && "<p>";
</script>

<svelte:head><title>Counter</title></svelte:head>

{#if count > 0}
  <button aria-label="Increment" on:click={() => count > 5 ? 0 : count++}>+</button>
{/if}
<input {data-testid} />
<slot name="footer" />

<style>
  button > span { color: red; }
</style>
`;

  it("tags markup only, through expressions containing >", async () => {
    const { out } = await run("Counter.svelte", src);
    expect(out).toContain(
      '<button aria-label="Increment" on:click={() => count > 5 ? 0 : count++} data-testid="button-increment">'
    );
    expect(out).toContain("<script>\n");
    expect(out).toContain("<style>\n");
    expect(out).toContain("<svelte:head><title>Counter</title>");
    expect(out).toContain('<slot name="footer" />');
    expect(out).toContain("<input {data-testid} />");
    expect(out.match(/data-testid="/g)).toHaveLength(1);
  });
});

describe("Astro", () => {
  const src = `---
const items = ["a", "b"];
const html = "<div>not markup</div>";
---
<nav aria-label="Main">
  {items.map((item) => <a href={\`/\${item}\`}>{item}</a>)}
</nav>
<Fragment set:html={html} />
<Card title="Pricing" />
`;

  it("leaves frontmatter alone and tags the template", async () => {
    const { out } = await run("Page.astro", src);
    expect(out.startsWith(src.split("<nav")[0])).toBe(true);
    expect(out).toContain('<nav aria-label="Main" data-testid="nav-main">');
    expect(out).toContain('<a href={`/${item}`} data-testid="a">');
    expect(out).toContain("<Fragment set:html={html} />");
    expect(out).toContain('<Card title="Pricing" data-testid="card-pricing" />');
  });
});

describe("Handlebars", () => {
  it("handles mustaches inside tags and ignores expression values", async () => {
    const src =
      '<div {{#if active}}class="on"{{/if}}><img alt="{{name}}" src="{{url}}"><a title="Home">x</a></div>';
    const { out } = await run("card.hbs", src);
    expect(out).toBe(
      '<div {{#if active}}class="on"{{/if}} data-testid="div"><img alt="{{name}}" src="{{url}}" data-testid="img"><a title="Home" data-testid="a-home">x</a></div>'
    );
  });

  it("supports the .handlebars extension", async () => {
    const { changed } = await run("card.handlebars", "<p></p>");
    expect(changed).toBe(true);
  });
});

describe("Handlebars comments", () => {
  it("does not tag markup inside {{!-- --}} or {{! }}", async () => {
    const { out } = await run(
      "c.hbs",
      "{{!-- <div></div> --}}{{! <span></span> }}<p></p>"
    );
    expect(out).toBe('{{!-- <div></div> --}}{{! <span></span> }}<p data-testid="p"></p>');
  });
});
