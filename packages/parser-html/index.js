import fs from "fs";
import { formatFor } from "./formats.js";

/**
 * Adds unique ids to a markup file. Supported formats are listed in
 * ./formats.js.
 *
 * @param {string} filePath - The path to the file.
 * @param {object} config - The configuration object.
 * @param {boolean} dry - If true, does not write changes back to disk.
 * @returns {boolean} - Returns true if changes were made.
 */
export default async function parseHTML(filePath, config, dry = false) {
  const format = formatFor(filePath);
  if (!format) return false;

  const originalContent = fs.readFileSync(filePath, "utf-8");
  const updatedContent = format.process(originalContent, config);

  if (updatedContent !== originalContent) {
    if (!dry) {
      fs.writeFileSync(filePath, updatedContent);
    }
    return true;
  }
  return false;
}
