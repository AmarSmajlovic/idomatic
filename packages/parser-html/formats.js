import { TEMPLATE_REGEX } from "./consts/index.js";
import { processTemplate, existingIdsIn } from "./utils/index.js";
import { createIdFactory } from "./idGen.js";
import { processPug } from "./utils/pug.js";
import { maskPattern, maskBalanced, composeMasks } from "./utils/mask.js";

/** Handlebars comments: `{{!-- ... --}}` and `{{! ... }}`. */
const maskHandlebarsComments = (c) =>
  maskPattern(maskPattern(c, /\{\{!--[\s\S]*?--\}\}/g), /\{\{![\s\S]*?\}\}/g);

/** PHP blocks: `<?php ... ?>`, `<?= ... ?>`, and an unclosed one at the end. */
const maskPhp = (c) => maskPattern(c, /<\?(?:php|=)?[\s\S]*?(?:\?>|$(?![\s\S]))/g);

/** Blade: comments, `@php ... @endphp`, inline `@php(...)`, and raw PHP. */
const maskBlade = composeMasks(
  (c) => maskPattern(c, /\{\{--[\s\S]*?--\}\}/g),
  (c) => maskPattern(c, /@php\b(?!\s*\()[\s\S]*?@endphp\b/g),
  (c) => maskBalanced(c, /@php\s*/, "(", ")"),
  maskPhp
);

/** Twig, Jinja, Nunjucks and Django comments: `{# ... #}`. */
const maskHashComments = (c) => maskPattern(c, /\{#[\s\S]*?#\}/g);

/** ERB and EJS: everything between `<%` and `%>`. */
const maskErb = (c) => maskPattern(c, /<%[\s\S]*?%>/g);

/**
 * Razor (.cshtml) and Blazor (.razor): comments, code blocks, explicit
 * expressions, the parenthesised part of `@if (...)`/`@foreach (...)`, and
 * directive lines whose generics (`@model List<Product>`) look like tags.
 */
const maskRazor = composeMasks(
  (c) => maskPattern(c, /@\*[\s\S]*?\*@/g),
  (c) => maskPattern(c, /^[ \t]*@(?:model|using|inject|inherits|page|typeparam|attribute|implements|layout|namespace|addTagHelper|removeTagHelper|preservewhitespace|rendermode)\b[^\n]*/gm),
  (c) => maskBalanced(c, /@(?:code|functions)?\s*(?=\{)/),
  (c) => maskBalanced(c, /@[\w.]*\s*(?=\()/, "(", ")")
);

// Blazor built-ins that pass unknown attributes through to their element.
const BLAZOR_PASS_THROUGH = new Set([
  "EditForm", "InputText", "InputTextArea", "InputNumber", "InputCheckbox",
  "InputDate", "InputSelect", "InputFile", "InputRadio", "NavLink",
]);

// Tag helpers and Razor markers that render no element of their own.
const RAZOR_NON_RENDERING = new Set([
  "text", "partial", "environment", "cache", "distributed-cache", "component",
]);

/**
 * MDX: code and links that only look like tags. Fenced code blocks, inline
 * code, ESM import/export blocks, JSX comments (slash-star inside braces)
 * and `<https://...>` autolinks.
 */
const maskMdx = composeMasks(
  (c) => maskPattern(c, /^[ \t]*(`{3,}|~{3,})[^\n]*\n[\s\S]*?^[ \t]*\1[ \t]*$/gm),
  (c) => maskPattern(c, /(`+)[^`\n][\s\S]*?\1/g),
  (c) => maskPattern(c, /^(?:import|export)\b[\s\S]*?(?=\n[ \t]*\n|(?![\s\S]))/gm),
  (c) => maskPattern(c, /\{\/\*[\s\S]*?\*\/\}/g),
  (c) => maskPattern(c, /<(?:https?|mailto|ftp):[^\s>]*>/g)
);

/** Runs `process` on the part after a leading `---` fence (Astro, MDX). */
function afterFrontmatter(content, process) {
  const fence = /^\s*---\r?\n[\s\S]*?\r?\n---/.exec(content);
  if (!fence) return process(content);
  return fence[0] + process(content.slice(fence[0].length));
}

/**
 * Each format says which files it handles and how to process them. The first
 * matching entry wins, so more specific suffixes (`.blade.php`) come first.
 */
export const formats = [
  {
    name: "blade",
    test: (file) => file.endsWith(".blade.php"),
    process: (content, config) =>
      processTemplate(content, config, {
        mask: maskBlade,
        // <x-slot> and <x-slot:name> only pass content into a component.
        skipTag: (tag) => tag === "x-slot" || tag.startsWith("x-slot:"),
      }),
  },
  {
    name: "php",
    test: (file) => file.endsWith(".php") || file.endsWith(".phtml"),
    process: (content, config) =>
      processTemplate(content, config, { mask: maskPhp }),
  },
  {
    name: "twig",
    test: (file) => file.endsWith(".twig"),
    process: (content, config) =>
      processTemplate(content, config, { mask: maskHashComments }),
  },
  {
    name: "jinja",
    test: (file) => /\.(jinja2?|j2|njk)$/.test(file),
    process: (content, config) =>
      processTemplate(content, config, { mask: maskHashComments }),
  },
  {
    name: "erb",
    test: (file) => file.endsWith(".erb") || file.endsWith(".ejs"),
    process: (content, config) =>
      processTemplate(content, config, { mask: maskErb }),
  },
  {
    name: "razor",
    test: (file) => file.endsWith(".cshtml") || file.endsWith(".razor"),
    process: (content, config, file) =>
      processTemplate(content, config, {
        mask: maskRazor,
        skipTag: (tag) =>
          RAZOR_NON_RENDERING.has(tag) ||
          tag.startsWith("vc:") ||
          // A Blazor component throws on a parameter it doesn't declare.
          (file.endsWith(".razor") && /^[A-Z]/.test(tag) && !BLAZOR_PASS_THROUGH.has(tag)),
      }),
  },
  {
    name: "ember-gjs",
    test: (file) => file.endsWith(".gjs") || file.endsWith(".gts"),
    process: (content, config) => {
      const blocks = /<template>([\s\S]*?)<\/template>/g;
      const existing = [...content.matchAll(blocks)].flatMap((m) =>
        existingIdsIn(m[1], config, maskHandlebarsComments)
      );
      // One factory for the whole file, so two components never share an id.
      const makeId = createIdFactory(config, existing);
      return content.replace(
        blocks,
        (_, body) =>
          `<template>${processTemplate(body, config, {
            mask: maskHandlebarsComments,
            makeId,
          })}</template>`
      );
    },
  },
  {
    name: "mdx",
    test: (file) => file.endsWith(".mdx"),
    process: (content, config) =>
      afterFrontmatter(content, (c) =>
        processTemplate(c, config, { mask: maskMdx })
      ),
  },
  {
    name: "pug",
    test: (file) => file.endsWith(".pug") || file.endsWith(".jade"),
    process: (content, config) => processPug(content, config),
  },
  {
    name: "vue",
    test: (file) => file.endsWith(".vue"),
    process: (content, config) => {
      const match = content.match(TEMPLATE_REGEX);
      if (!match) return content;
      const updated = processTemplate(match[1], config);
      return content.replace(TEMPLATE_REGEX, () => `<template>${updated}</template>`);
    },
  },
  {
    name: "svelte",
    test: (file) => file.endsWith(".svelte"),
    process: (content, config) =>
      processTemplate(content, config, { component: true }),
  },
  {
    name: "astro",
    test: (file) => file.endsWith(".astro"),
    process: (content, config) =>
      afterFrontmatter(content, (c) =>
        processTemplate(c, config, { component: true })
      ),
  },
  {
    name: "handlebars",
    test: (file) => file.endsWith(".hbs") || file.endsWith(".handlebars"),
    process: (content, config) =>
      processTemplate(content, config, { mask: maskHandlebarsComments }),
  },
  {
    name: "html",
    test: (file) => file.endsWith(".html") || file.endsWith(".htm"),
    // Django and Jinja templates are often plain .html; if a file uses
    // {% %} tags, its {# #} comments are skipped too.
    process: (content, config) =>
      processTemplate(content, config, {
        mask: content.includes("{%") ? maskHashComments : undefined,
      }),
  },
];

export function formatFor(filePath) {
  const file = filePath.toLowerCase();
  const format = formats.find((f) => f.test(file));
  return (
    format && {
      ...format,
      process: (content, config) => format.process(content, config, file),
    }
  );
}

