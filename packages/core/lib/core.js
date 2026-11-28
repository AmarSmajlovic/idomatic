import path from "path";
import { pathToFileURL } from "url";
import resolveFrom from "resolve-from";

const parserMap = {
  ".js": "@idomatic/parser-js",
  ".jsx": "@idomatic/parser-js",
  ".ts": "@idomatic/parser-js",
  ".tsx": "@idomatic/parser-js",
  ".html": "@idomatic/parser-html",
  ".vue": "@idomatic/parser-html",
  ".svelte": "@idomatic/parser-html",
  ".astro": "@idomatic/parser-html",
  ".hbs": "@idomatic/parser-html",
  ".handlebars": "@idomatic/parser-html",
  ".php": "@idomatic/parser-html",
  ".phtml": "@idomatic/parser-html",
  ".twig": "@idomatic/parser-html",
  ".jinja": "@idomatic/parser-html",
  ".jinja2": "@idomatic/parser-html",
  ".j2": "@idomatic/parser-html",
  ".njk": "@idomatic/parser-html",
  ".erb": "@idomatic/parser-html",
  ".ejs": "@idomatic/parser-html",
  ".cshtml": "@idomatic/parser-html",
  ".razor": "@idomatic/parser-html",
  ".gjs": "@idomatic/parser-html",
  ".gts": "@idomatic/parser-html",
  ".mdx": "@idomatic/parser-html",
  ".pug": "@idomatic/parser-html",
  ".jade": "@idomatic/parser-html",
  ".swift": "@idomatic/parser-swift",
  ".dart": "@idomatic/parser-dart",
  ".kt": "@idomatic/parser-kotlin",
};

export async function processFile(filePath, config, dry = false) {
  const ext = path.extname(filePath).toLowerCase();
  const parserPackage = parserMap[ext];

  if (!parserPackage) {
    console.warn(`⛔ Skipping unsupported file: ${filePath}`);
    return false;
  }

  try {
    const resolvedPath = resolveFrom(process.cwd(), parserPackage);
    const resolvedURL = pathToFileURL(resolvedPath).href;
    const parser = await import(resolvedURL);

    const result = await parser.default(filePath, config, dry);
    return result;
  } catch (err) {
    if (err.code === "MODULE_NOT_FOUND") {
      console.error(
        `❌ Missing parser for ${filePath} — install it with: npm i -D ${parserPackage}`
      );
    } else {
      console.error(
        `❌ Failed to load parser "${parserPackage}" for ${filePath}`,
        err
      );
    }
    return false;
  }
}
