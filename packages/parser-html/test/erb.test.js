import { describe, it, expect, beforeEach, afterEach } from "vitest";
import fs from "fs";
import os from "os";
import path from "path";
import parseHTML from "../index.js";

const config = { attributeName: "data-testid", prefix: "", excludeTags: [] };
let dir;
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "idomatic-erb-"));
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

describe("ERB", () => {
  const src = `<%# <div>old</div> %>
<section class="cart" <% if @items.size > 3 %>data-scroll<% end %>>
  <% @items.each do |item| -%>
    <article title="<%= item.name %>">
      <h2><%= item.name %></h2>
      <%= link_to "Remove", item_path(item), method: :delete %>
    </article>
  <% end -%>
  <button aria-label="Check out">Pay</button>
</section>
`;

  it("tags markup and leaves Ruby alone", async () => {
    const { out } = await run("cart.html.erb", src);
    expect(out).toContain("<%# <div>old</div> %>");
    expect(out).toContain('<section class="cart" <% if @items.size > 3 %>data-scroll<% end %> data-testid="section">');
    expect(out).toContain('<article title="<%= item.name %>" data-testid="article">');
    expect(out).toContain('<h2 data-testid="h2">');
    expect(out).toContain('<button aria-label="Check out" data-testid="button-check-out">');
    expect(out.match(/data-testid="/g)).toHaveLength(4);
    expect((await run("cart.html.erb", out)).changed).toBe(false);
  });

  it("handles EJS the same way", async () => {
    const { out } = await run(
      "list.ejs",
      "<ul><% items.forEach(function (i) { if (i.n > 0) { %><li><%= i.n %></li><% } }) %></ul>"
    );
    expect(out).toBe(
      '<ul data-testid="ul"><% items.forEach(function (i) { if (i.n > 0) { %><li data-testid="li"><%= i.n %></li><% } }) %></ul>'
    );
  });
});
