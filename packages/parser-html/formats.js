import { TEMPLATE_REGEX } from "./consts/index.js";
import { processTemplate } from "./utils/index.js";
import { maskPattern } from "./utils/mask.js";

/** Handlebars comments: `{{!-- ... --}}` and `{{! ... }}`. */
const maskHandlebarsComments = (c) =>
  maskPattern(maskPattern(c, /\{\{!--[\s\S]*?--\}\}/g), /\{\{![\s\S]*?\}\}/g);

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
    process: (content, config) => processTemplate(content, config),
  },
];

export function formatFor(filePath) {
  const file = filePath.toLowerCase();
  return formats.find((f) => f.test(file));
}

