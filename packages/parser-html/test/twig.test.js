import { describe, it, expect, beforeEach, afterEach } from "vitest";
import fs from "fs";
import os from "os";
import path from "path";
import parseHTML from "../index.js";

const config = { attributeName: "data-testid", prefix: "", excludeTags: [] };
let dir;
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "idomatic-twig-"));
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

describe("Twig", () => {
  const src = `{# <div>old banner</div> #}
{% extends "base.html.twig" %}
{% block body %}
  <ul class="products" {% if products|length > 3 %}data-grid{% endif %}>
    {% for p in products %}
      <li title="{{ p.name }}"><a href="{{ path('product', {id: p.id}) }}">{{ p.name }}</a></li>
    {% endfor %}
  </ul>
  <button aria-label="Load more">More</button>
{% endblock %}
`;

  it("tags markup and leaves comments and tags alone", async () => {
    const { out } = await run("list.html.twig", src);
    expect(out).toContain("{# <div>old banner</div> #}");
    expect(out).toContain(
      '<ul class="products" {% if products|length > 3 %}data-grid{% endif %} data-testid="ul">'
    );
    expect(out).toContain(`<li title="{{ p.name }}" data-testid="li">`);
    expect(out).toContain(`<a href="{{ path('product', {id: p.id}) }}" data-testid="a">`);
    expect(out).toContain('<button aria-label="Load more" data-testid="button-load-more">');
    expect(out.match(/data-testid="/g)).toHaveLength(4);
  });

  it("is idempotent", async () => {
    const { out } = await run("a.twig", src);
    expect((await run("a.twig", out)).changed).toBe(false);
  });
});
