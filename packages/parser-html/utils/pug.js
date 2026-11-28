import MagicString from "magic-string";
import { createIdFactory } from "../idGen.js";

// Lines that start with these words are Pug keywords, not elements.
const KEYWORDS = new Set([
  "doctype", "include", "extends", "block", "append", "prepend", "mixin",
  "if", "else", "unless", "case", "when", "default", "each", "for", "while",
  "yield",
]);

const DESCRIPTIVE_ATTRS = ["aria-label", "name", "placeholder", "alt", "title", "label", "role", "type"];

// tag, then .class / #id shorthands, then optional &attributes(...)
const ELEMENT = /^([a-zA-Z][\w-]*(?::[\w-]+)*)?((?:[.#][\w-]+)*)/;

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Index just past the `)` that closes the `(` at `open`, skipping strings. */
function closingParen(src, open) {
  let depth = 0;
  let quote = null;
  for (let i = open; i < src.length; i++) {
    const ch = src[i];
    if (quote) {
      if (ch === "\\") i++;
      else if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'" || ch === "`") {
      quote = ch;
    } else if (ch === "(") {
      depth++;
    } else if (ch === ")" && --depth === 0) {
      return i + 1;
    }
  }
  return -1;
}

function attrValue(attrs, name) {
  const m = new RegExp(`(?:^|[\\s,(])${escapeRegExp(name)}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`).exec(attrs);
  return m ? m[1] ?? m[2] : "";
}

function describe(attrs) {
  for (const name of DESCRIPTIVE_ATTRS) {
    const value = attrValue(attrs, name);
    if (value && !/[{}#]/.test(value)) return value;
  }
  return "";
}

/**
 * Reads one element at `pos` (tag, shorthands, attribute list). Returns where
 * an id would go and where the element ends, or null if this isn't one.
 */
function readElement(src, pos) {
  const m = ELEMENT.exec(src.slice(pos));
  if (!m || (!m[1] && !m[2])) return null;
  const tag = m[1] || "div";
  const shorthand = m[2];
  let end = pos + m[0].length;
  let attrs = "";
  let attrsOpen = -1;

  if (src.startsWith("&attributes", end)) {
    const close = closingParen(src, end + "&attributes".length);
    if (close === -1) return null;
    end = close;
  }
  if (src[end] === "(") {
    const close = closingParen(src, end);
    if (close === -1) return null;
    attrsOpen = end;
    attrs = src.slice(end, close);
    end = close;
  }
  return { tag, shorthand, attrs, attrsOpen, nameEnd: pos + m[0].length, end };
}

/**
 * Adds ids to a Pug template.
 *
 * @param {string} content - The .pug source.
 * @param {object} config - attributeName, prefix, excludeTags, idStrategy.
 * @returns {string} - The updated source.
 */
export function processPug(content, config) {
  const { attributeName, excludeTags = [] } = config;
  const ms = new MagicString(content);
  const lines = content.split("\n");
  const offsets = [];
  let acc = 0;
  for (const line of lines) {
    offsets.push(acc);
    acc += line.length + 1;
  }

  const hasAttr = (el) =>
    new RegExp(`(?:^|[\\s,(])${escapeRegExp(attributeName)}\\s*=`).test(el.attrs) ||
    (attributeName === "id" && /#[\w-]/.test(el.shorthand));

  // First pass: collect existing ids so new ones never collide.
  const existing = [];
  for (const m of content.matchAll(/(?:^|[\s,(])([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
    if (m[1] === attributeName) existing.push(m[2] ?? m[3]);
  }
  if (attributeName === "id") {
    for (const m of content.matchAll(/^[ \t]*[\w-]*(?:\.[\w-]+)*#([\w-]+)/gm)) existing.push(m[1]);
  }
  const makeId = createIdFactory(config, existing);

  let skipDeeperThan = -1; // indentation of a comment or text block owner
  let resumeAt = 0; // offset past a multi-line attribute list

  for (let n = 0; n < lines.length; n++) {
    const line = lines[n];
    const start = offsets[n];
    if (start < resumeAt) continue;

    const body = line.trimStart();
    if (!body) continue;
    const indent = line.length - body.length;

    if (skipDeeperThan >= 0) {
      if (indent > skipDeeperThan) continue;
      skipDeeperThan = -1;
    }

    // Comments (and their indented children), code, text, mixin calls,
    // outputs, raw HTML lines and filters.
    if (body.startsWith("//")) {
      skipDeeperThan = indent;
      continue;
    }
    if (/^[-|+=!<:]/.test(body)) continue;
    const firstWord = /^[\w-]+/.exec(body)?.[0];
    if (firstWord && KEYWORDS.has(firstWord) && !/^[\w-]+[.#(]/.test(body)) continue;

    // An element, possibly followed by `: child` block expansion.
    let pos = start + indent;
    while (pos < content.length) {
      const el = readElement(content, pos);
      if (!el) break;

      if (!excludeTags.includes(el.tag) && !hasAttr(el)) {
        const id = makeId([el.tag, describe(el.attrs)]);
        if (el.attrsOpen >= 0) {
          ms.appendLeft(el.end - 1, ` ${attributeName}="${id}"`);
        } else {
          ms.appendLeft(el.nameEnd, `(${attributeName}="${id}")`);
        }
      }

      resumeAt = el.end;
      // `p.` / `script.`: the indented lines below are plain text.
      if (content[el.end] === "." && /\s/.test(content[el.end + 1] ?? "\n")) {
        skipDeeperThan = indent;
        break;
      }
      const expansion = /^:\s+/.exec(content.slice(el.end, el.end + 10));
      if (!expansion) break;
      pos = el.end + expansion[0].length;
    }
  }

  return ms.toString();
}
