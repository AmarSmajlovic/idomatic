import fs from "fs";
import path from "path";
import { TEMPLATE_REGEX as templateRegex } from "./consts/index.js";
import {
  processComponentContent,
  processHtmlContent,
  processVueTemplate,
} from "./utils/index.js";

const COMPONENT_EXTS = new Set([".svelte", ".astro"]);
const MARKUP_EXTS = new Set([".html", ".hbs", ".handlebars"]);

/**
 * Parses an HTML, Vue, Svelte, Astro or Handlebars file and adds unique ids.
 *
 * @param {string} filePath - The path to the file.
 * @param {object} config - The configuration object.
 * @param {boolean} dry - If true, does not write changes back to disk.
 * @returns {boolean} - Returns true if changes were made.
 */
export default async function parseHTML(filePath, config, dry = false) {
  const ext = path.extname(filePath).toLowerCase();
  const originalContent = fs.readFileSync(filePath, "utf-8");
  let updatedContent = originalContent;

  if (ext === ".vue") {
    const match = originalContent.match(templateRegex);
    if (match) {
      const newTemplate = processVueTemplate(match[1], config);
      updatedContent = originalContent.replace(
        templateRegex,
        () => `<template>${newTemplate}</template>`
      );
    }
  } else if (COMPONENT_EXTS.has(ext)) {
    updatedContent = processComponentContent(originalContent, config);
  } else if (MARKUP_EXTS.has(ext)) {
    updatedContent = processHtmlContent(originalContent, config);
  }

  if (updatedContent !== originalContent) {
    if (!dry) {
      fs.writeFileSync(filePath, updatedContent);
    }
    return true;
  }
  return false;
}
