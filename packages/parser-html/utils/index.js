import MagicString from "magic-string";
import { createIdFactory } from "../idGen.js";

// Attributes that describe an element well, in priority order.
const DESCRIPTIVE_ATTRS = [
  "aria-label",
  "name",
  "placeholder",
  "alt",
  "title",
  "label",
  "role",
  "type",
];

// Elements whose content is raw text, never markup.
const RAW_TEXT_TAGS = new Set(["script", "style", "textarea", "title"]);

// Elements that render nothing of their own or reject attributes in
// component templates (Svelte, Astro), so an id there is wrong or a no-op.
const NON_RENDERING_TAGS = new Set(["slot", "Fragment", "script", "style"]);

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Walks markup and returns every opening tag. Unlike a single regex, it treats
 * quoted strings and `{...}`, `{{...}}` and `(...)` inside a tag as opaque, so
 * `onclick={() => a > b}` (Svelte, Astro), `{{#if x}}class="a"{{/if}}`
 * (Handlebars) or `@if($a > $b)` (Blade) do not end the tag early. Comments
 * and raw-text element bodies (script, style, ...) are skipped.
 */
function findOpeningTags(content) {
  const tags = [];
  let i = 0;

  while (i < content.length) {
    const lt = content.indexOf("<", i);
    if (lt === -1) break;

    if (content.startsWith("<!--", lt)) {
      const end = content.indexOf("-->", lt + 4);
      i = end === -1 ? content.length : end + 3;
      continue;
    }

    const nameMatch = /^<([a-zA-Z][\w:.-]*)/.exec(content.slice(lt, lt + 200));
    if (!nameMatch) {
      i = lt + 1;
      continue;
    }

    const tagName = nameMatch[1];
    let j = lt + nameMatch[0].length;
    let quote = null;
    let depth = 0;

    for (; j < content.length; j++) {
      const ch = content[j];
      if (quote) {
        if (ch === quote) quote = null;
      } else if (ch === '"' || ch === "'" || (ch === "`" && depth > 0)) {
        quote = ch;
      } else if (ch === "{" || ch === "(") {
        depth++;
      } else if (ch === "}" || ch === ")") {
        depth = Math.max(0, depth - 1);
      } else if (ch === ">" && depth === 0) {
        break;
      }
    }

    if (j >= content.length) break; // unterminated tag

    const selfClosing = content[j - 1] === "/";
    const attrsStart = lt + nameMatch[0].length;
    const attributesStr = content.slice(attrsStart, selfClosing ? j - 1 : j);
    tags.push({
      start: lt,
      tagName,
      attributesStr,
      attrsStart,
      attrsEnd: selfClosing ? j - 1 : j,
    });
    i = j + 1;

    if (RAW_TEXT_TAGS.has(tagName.toLowerCase()) && !selfClosing) {
      const close = new RegExp(`</${escapeRegExp(tagName)}\\s*>`, "i");
      const rest = close.exec(content.slice(i));
      i = rest ? i + rest.index + rest[0].length : content.length;
    }
  }

  return tags;
}

function getAttrValue(attributesStr, attrName) {
  const re = new RegExp(
    `(?:^|\\s)${escapeRegExp(attrName)}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`,
    "i"
  );
  const match = attributesStr.match(re);
  if (!match) return "";
  return match[1] ?? match[2] ?? "";
}

function describe(attributesStr) {
  for (const name of DESCRIPTIVE_ATTRS) {
    const value = getAttrValue(attributesStr, name);
    // Skip values that are template expressions: "{{label}}", "${label}",
    // or Razor's "@item.Name".
    if (value && !/[{}]/.test(value) && !/^\s*@/.test(value)) return value;
  }
  return "";
}

function hasAttribute(attributesStr, attributeName) {
  const name = escapeRegExp(attributeName);
  // `id="x"`, `id={x}`, Vue `:id="x"` / `v-bind:id`, and Svelte shorthand `{id}`.
  return new RegExp(
    `(?:^|\\s)(?::|v-bind:)?${name}\\s*=|\\{\\s*${name}\\s*\\}`
  ).test(attributesStr);
}

function collectExistingIds(tags, attributeName) {
  return tags
    .map((t) => getAttrValue(t.attributesStr, attributeName))
    .filter(Boolean);
}

/**
 * Inserts semantic, unique ids into every eligible tag of an HTML-like string
 * while preserving the original formatting.
 *
 * @param {string} content - The markup.
 * @param {object} config - The configuration object.
 * @param {string} config.attributeName - The attribute name to add.
 * @param {string} [config.prefix] - The prefix for generated ids.
 * @param {string[]} [config.excludeTags] - Tag names to skip.
 * @param {object} [options]
 * @param {(content: string) => string} [options.mask] - Blanks embedded code
 *   (same length) so it is never scanned; see ./mask.js.
 * @param {(tagName: string) => boolean} [options.skipTag] - Format-specific
 *   tags that never get an id.
 * @param {boolean} [options.component] - Svelte/Astro: skip `slot`,
 *   `Fragment`, `svelte:*` and top-level script/style, and `<svelte:head>` content.
 * @param {(parts: string[]) => string} [options.makeId] - A shared id factory,
 *   when several templates in one file must not collide.
 * @param {string} [options.quote] - Quote for the new attribute value; `'`
 *   when the template itself sits inside a double-quoted JS string.
 * @param {{ ms: MagicString, offset: number }} [options.target] - Write into
 *   an existing MagicString at `offset` instead of a new one, for templates
 *   embedded in a larger file (Lit, Angular inline). The return value is then
 *   that whole file.
 * @returns {string} - The updated markup.
 */
export function processTemplate(content, config, options = {}) {
  const { mask, skipTag, component = false, quote = '"' } = options;
  const { attributeName, excludeTags = [] } = config;
  const scan = mask ? mask(content) : content;
  const ms = options.target ? options.target.ms : new MagicString(content);
  const offset = options.target ? options.target.offset : 0;
  const tags = findOpeningTags(scan);
  const makeId =
    options.makeId ||
    createIdFactory(config, collectExistingIds(tags, attributeName));

  // `<svelte:head>` content goes into document.head, not the rendered page.
  const headRanges = component
    ? [...scan.matchAll(/<svelte:head[\s\S]*?<\/svelte:head>/g)].map(
        (m) => [m.index, m.index + m[0].length]
      )
    : [];

  for (const { start, tagName, attributesStr, attrsStart, attrsEnd } of tags) {
    if (excludeTags.includes(tagName)) continue;
    if (skipTag && skipTag(tagName)) continue;
    if (headRanges.some(([from, to]) => start > from && start < to)) continue;
    if (
      component &&
      (NON_RENDERING_TAGS.has(tagName) || tagName.startsWith("svelte:"))
    ) {
      continue;
    }
    if (hasAttribute(attributesStr, attributeName)) continue;

    const idValue = makeId([tagName, describe(attributesStr)]);
    // Insert after the last attribute of the *original* text, so spacing
    // before `>` or `/>` is kept (`<input name="a" id="x" />`) and a masked
    // block at the end (`<% end %>`) stays before the new id, not after it.
    const insertAt =
      attrsStart + content.slice(attrsStart, attrsEnd).trimEnd().length;
    ms.appendLeft(offset + insertAt, ` ${attributeName}=${quote}${idValue}${quote}`);
  }

  return ms.toString();
}

/** Ids already present in a template, for seeding a shared factory. */
export function existingIdsIn(content, config, mask) {
  const tags = findOpeningTags(mask ? mask(content) : content);
  return collectExistingIds(tags, config.attributeName);
}
