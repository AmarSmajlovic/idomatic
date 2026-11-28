import { describe, it, expect, beforeEach, afterEach } from "vitest";
import fs from "fs";
import os from "os";
import path from "path";
import parseHTML from "../index.js";

const config = { attributeName: "id", prefix: "", excludeTags: [] };
let dir;
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "idomatic-mdx-"));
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

describe("MDX", () => {
  const src = `---
title: <Not a tag>
---
import { Callout } from "../components/Callout";
export const meta = {
  hero: <span>in an export</span>,
};

# Getting started

Use \`<button>\` for actions, see <https://example.com/docs>.

{/* <aside>draft</aside> */}

<Callout type="warning" title="Heads up">
  Back up your data first.
</Callout>

\`\`\`html
<div class="example">not real markup</div>
\`\`\`

~~~jsx
<App />
~~~

<details>
  <summary>More</summary>
  <img alt="Diagram" src="/d.png" />
</details>
`;

  it("tags JSX in the document but not code, links, comments or ESM", async () => {
    const { out } = await run("guide.mdx", src);
    expect(out).toContain("title: <Not a tag>");
    expect(out).toContain("hero: <span>in an export</span>");
    expect(out).toContain("Use `<button>` for actions, see <https://example.com/docs>.");
    expect(out).toContain("{/* <aside>draft</aside> */}");
    expect(out).toContain('<Callout type="warning" title="Heads up" id="callout-heads-up">');
    expect(out).toContain('<div class="example">not real markup</div>');
    expect(out).toContain("<App />");
    expect(out).toContain('<details id="details">');
    expect(out).toContain('<summary id="summary">');
    expect(out).toContain('<img alt="Diagram" src="/d.png" id="img-diagram" />');
    expect(out.match(/ id="/g)).toHaveLength(4);
    expect((await run("guide.mdx", out)).changed).toBe(false);
  });
});
