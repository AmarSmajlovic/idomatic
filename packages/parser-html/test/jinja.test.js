import { describe, it, expect, beforeEach, afterEach } from "vitest";
import fs from "fs";
import os from "os";
import path from "path";
import parseHTML from "../index.js";

const config = { attributeName: "data-testid", prefix: "", excludeTags: [] };
let dir;
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "idomatic-jinja-"));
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

const src = `{# <section>draft</section> #}
{% extends "base.html" %}
{% block content %}
<form method="post" {% if form.errors|length > 0 %}class="has-errors"{% endif %}>
  {% csrf_token %}
  <input name="username" placeholder="{{ _('Username') }}">
  <button type="submit">{% trans "Sign in" %}</button>
</form>
{% endblock %}
`;

describe.each(["login.jinja", "login.jinja2", "login.j2", "login.njk", "login.html"])(
  "Jinja-style template %s",
  (name) => {
    it("tags markup, skips {# #} comments", async () => {
      const { out } = await run(name, src);
      expect(out).toContain("{# <section>draft</section> #}");
      expect(out).toContain(
        '<form method="post" {% if form.errors|length > 0 %}class="has-errors"{% endif %} data-testid="form">'
      );
      expect(out).toContain(`<input name="username" placeholder="{{ _('Username') }}" data-testid="input-username">`);
      expect(out).toContain('<button type="submit" data-testid="button-submit">');
      expect(out.match(/data-testid="/g)).toHaveLength(3);
      expect((await run(name, out)).changed).toBe(false);
    });
  }
);

it("does not mask {# in a plain HTML file without template tags", async () => {
  const { out } = await run("plain.html", "<p>{#</p><b>x</b><i>#}</i>");
  expect(out.match(/data-testid="/g)).toHaveLength(3);
});
