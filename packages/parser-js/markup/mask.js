/**
 * Masking: template languages embed code in markup (`<?php ?>`, `<% %>`,
 * `{# #}`, `@{ }`...). That code can contain `<` and `>` that look like tags or
 * end a tag early. Before scanning, those regions are replaced with spaces of
 * the same length (newlines kept), so every index still lines up with the
 * original file and edits land in the right place.
 */

export function blank(str) {
  return str.replace(/[^\n]/g, " ");
}

/** Blanks every match of a global regex. */
export function maskPattern(content, re) {
  return content.replace(re, (m) => blank(m));
}

/**
 * Blanks regions that start with `startRe` (which must end right before the
 * opening bracket) and run to the matching closing bracket. Quoted strings
 * inside are skipped so a `}` in a string does not close the block.
 */
export function maskBalanced(content, startRe, open = "{", close = "}") {
  const re = new RegExp(startRe.source, startRe.flags.includes("g") ? startRe.flags : startRe.flags + "g");
  let out = content;
  let match;
  while ((match = re.exec(content)) !== null) {
    const from = match.index;
    let i = from + match[0].length;
    if (content[i] !== open) continue;
    let depth = 0;
    let quote = null;
    for (; i < content.length; i++) {
      const ch = content[i];
      if (quote) {
        if (ch === "\\") i++;
        else if (ch === quote) quote = null;
      } else if (ch === '"' || ch === "'" || ch === "`") {
        quote = ch;
      } else if (ch === open) {
        depth++;
      } else if (ch === close && --depth === 0) {
        break;
      }
    }
    const to = Math.min(i + 1, content.length);
    out = out.slice(0, from) + blank(content.slice(from, to)) + out.slice(to);
    re.lastIndex = to;
  }
  return out;
}

/** Applies several masks in order. */
export function composeMasks(...masks) {
  return (content) => masks.reduce((acc, mask) => mask(acc), content);
}
