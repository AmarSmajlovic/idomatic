import fs from "fs";
import { fileURLToPath } from "url";
import { Parser, Language } from "web-tree-sitter";
import { createIdFactory } from "./idGen.js";

/**
 * Jetpack Compose support: gives controls a `Modifier.testTag("…")`, so
 * Compose UI tests can use `onNodeWithTag("button-log-in")`.
 *
 * A call that already passes `modifier = …` gets `.testTag("…")` at the end
 * of it; otherwise `modifier = Modifier.testTag("…")` is added. The imports
 * for `Modifier` and `testTag` are added when missing.
 */
export const CONTROLS = [
  // Buttons
  "Button", "TextButton", "OutlinedButton", "ElevatedButton", "FilledTonalButton",
  "IconButton", "FilledIconButton", "OutlinedIconButton", "IconToggleButton",
  "FloatingActionButton", "SmallFloatingActionButton", "LargeFloatingActionButton",
  "ExtendedFloatingActionButton",
  // Input
  "TextField", "OutlinedTextField", "BasicTextField", "SecureTextField", "OutlinedSecureTextField",
  "Checkbox", "TriStateCheckbox", "Switch", "RadioButton", "Slider", "RangeSlider",
  "SegmentedButton", "SearchBar", "DockedSearchBar",
  "AssistChip", "FilterChip", "InputChip", "SuggestionChip",
  // Content
  "Text", "ClickableText", "Icon", "Image", "AsyncImage", "ListItem", "Tab", "LeadingIconTab",
  "NavigationBarItem", "NavigationRailItem", "NavigationDrawerItem", "DropdownMenuItem",
  "CircularProgressIndicator", "LinearProgressIndicator",
];

const IMPORTS = {
  Modifier: "androidx.compose.ui.Modifier",
  testTag: "androidx.compose.ui.platform.testTag",
};

let parserPromise;
function getParser() {
  parserPromise ??= (async () => {
    await Parser.init();
    const wasm = fileURLToPath(new URL("./grammar/tree-sitter-kotlin.wasm", import.meta.url));
    const parser = new Parser();
    parser.setLanguage(await Language.load(wasm));
    return parser;
  })();
  return parserPromise;
}

function walk(node, visit) {
  visit(node);
  for (const child of node.namedChildren) walk(child, visit);
}

/**
 * `Text("a")` is call_expression(identifier, value_arguments). A trailing
 * lambda wraps it: call_expression(call_expression(Button, args), lambda).
 * Returns the parts, or null if `node` is not the innermost call.
 */
function asCall(node) {
  if (node.type !== "call_expression") return null;
  const callee = node.child(0);
  if (callee?.type !== "identifier") return null;
  const args = node.namedChildren.find((c) => c.type === "value_arguments") ?? null;
  const outer = node.parent?.type === "call_expression" && node.parent.child(0)?.id === node.id ? node.parent : node;
  const lambda =
    node.namedChildren.find((c) => c.type === "annotated_lambda") ??
    (outer !== node ? outer.namedChildren.find((c) => c.type === "annotated_lambda") : null);
  if (!args && !lambda) return null;
  return { name: callee.text, node, outer, args, lambda };
}

/** The callee name of the call this lambda/argument belongs to. */
function callNameOf(callExpression) {
  let first = callExpression.child(0);
  while (first?.type === "call_expression") first = first.child(0);
  return first?.type === "identifier" ? first.text : null;
}

function argumentsOf(args) {
  if (!args) return [];
  return args.namedChildren
    .filter((c) => c.type === "value_argument")
    .map((arg) => {
      const hasName = arg.children.some((c) => c.type === "=");
      const named = arg.namedChildren;
      return {
        node: arg,
        name: hasName ? named[0].text : null,
        value: hasName ? named[named.length - 1] : named[0],
      };
    });
}

/** The fixed text of a string literal: "Hi $name" reads as "Hi". */
function staticString(node) {
  if (node?.type !== "string_literal") return "";
  // The grammar splits "$name" into "$" and "name, …", so join first.
  return node.namedChildren
    .map((c) => (c.type === "string_content" ? c.text : " "))
    .join("")
    .replace(/\$\w+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * The first label inside a lambda or expression: a contentDescription
 * (`Icon(…, contentDescription = "Delete account")`) or a Text("…").
 */
function textInside(node) {
  let found = "";
  walk(node, (n) => {
    if (found) return;
    const call = asCall(n);
    if (!call) return;
    const args = argumentsOf(call.args);
    found = staticString(args.find((a) => a.name === "contentDescription")?.value);
    if (!found && call.name === "Text") {
      found = staticString(args.find((a) => !a.name || a.name === "text")?.value);
    }
  });
  return found;
}

function describe(call, source) {
  const args = argumentsOf(call.args);
  const named = (key) => args.find((a) => a.name === key)?.value;

  const description = staticString(named("contentDescription"));
  if (description) return description;

  const first = args.find((a) => !a.name || a.name === "text");
  const own = staticString(first?.value);
  if (own) return own;

  for (const key of ["label", "text", "placeholder", "headlineContent", "title", "content"]) {
    const value = named(key);
    const text = value && (staticString(value) || textInside(value));
    if (text) return text;
  }
  if (call.lambda) {
    const text = textInside(call.lambda);
    if (text) return text;
  }

  const span = source.slice(call.node.startIndex, call.outer.endIndex);
  // Icon(Icons.Default.Add), Image(painterResource(R.drawable.logo))
  const icon = /\bIcons\.(?:\w+\.)?(\w+)/.exec(span);
  if (icon) return icon[1];
  const drawable = /\bR\.drawable\.(\w+)/.exec(span);
  if (drawable) return drawable[1];

  // TextField(value = email, ...) / Checkbox(checked = remember, ...)
  for (const key of ["value", "checked", "selected"]) {
    const m = /^(?:\w+\.)*(\w+)$/.exec(named(key)?.text ?? "");
    if (m && !/^(true|false)$/.test(m[1])) return m[1];
  }
  return "";
}

/** The @Composable function this node is in, or null. */
function composableOf(node) {
  for (let n = node.parent; n; n = n.parent) {
    if (n.type !== "function_declaration") continue;
    const annotations = n.namedChildren.find((c) => c.type === "modifiers")?.text ?? "";
    return /@Composable\b/.test(annotations) ? n : null;
  }
  return null;
}

/**
 * Inside a @Composable function, outside previews and outside the content
 * of another control (`Button { Text("Log in") }`), which Compose merges
 * into the control.
 */
function inTaggableContext(call, controls) {
  const fn = composableOf(call.node);
  if (!fn) return false;
  const annotations = fn.namedChildren.find((c) => c.type === "modifiers")?.text ?? "";
  if (/@(\w+\.)*\w*Preview\b/.test(annotations)) return false;

  for (let n = call.outer.parent; n && n.id !== fn.id; n = n.parent) {
    if (n.type === "ERROR" || n.isMissing) return false;
    if (n.type === "call_expression" && controls.has(callNameOf(n))) return false;
  }
  return true;
}

/** Ends a chain with `.testTag(...)`, unless it is not a plain chain. */
function appendTag(value, tag) {
  if (!["identifier", "call_expression", "navigation_expression"].includes(value?.type)) return null;
  return { at: value.endIndex, text: `.testTag(${tag})` };
}

function tagInsertion(content, call, tag) {
  const args = argumentsOf(call.args);
  const modifier = args.find((a) => a.name === "modifier");
  if (modifier) return appendTag(modifier.value, tag);
  // Text("a", Modifier.padding(4.dp)): a positional modifier.
  const positional = args.find((a) => !a.name && /^[Mm]odifier\b/.test(a.value?.text ?? ""));
  if (positional) return appendTag(positional.value, tag);

  const arg = `modifier = Modifier.testTag(${tag})`;
  if (!call.args) return { at: call.lambda.startIndex, text: `(${arg}) ` };
  const close = call.args.lastChild; // ")"
  const before = close.previousSibling;
  if (!args.length) return { at: close.startIndex, text: arg };
  if (before?.type === ",") {
    if (/\n[ \t]*$/.test(content.slice(0, close.startIndex))) {
      const last = args[args.length - 1].node;
      const lineStart = content.lastIndexOf("\n", last.startIndex - 1) + 1;
      const indent = /^[ \t]*/.exec(content.slice(lineStart))[0];
      return { at: before.endIndex, text: `\n${indent}${arg},` };
    }
    return { at: before.endIndex, text: ` ${arg}` };
  }
  if (/\n[ \t]*$/.test(content.slice(0, close.startIndex))) {
    const last = args[args.length - 1].node;
    const lineStart = content.lastIndexOf("\n", last.startIndex - 1) + 1;
    const indent = /^[ \t]*/.exec(content.slice(lineStart))[0];
    return { at: last.endIndex, text: `,\n${indent}${arg}` };
  }
  return { at: close.startIndex, text: `, ${arg}` };
}

/** Adds the imports the new code needs, in sorted position. */
function addImports(content, needed) {
  const lines = content.split("\n");
  const imports = lines
    .map((line, i) => ({ line, i, path: /^import\s+([\w.]*\w(?:\.\*)?)/.exec(line)?.[1] }))
    .filter((l) => l.path);
  const has = (path) =>
    imports.some((l) => l.path === path || l.path === path.replace(/\.\w+$/, ".*"));

  for (const path of needed) {
    if (has(path)) continue;
    const after = imports.find((l) => l.path > path);
    const at = after
      ? after.i
      : imports.length
        ? imports[imports.length - 1].i + 1
        : lines.findIndex((l) => /^package\s/.test(l)) + 1;
    // The first import gets a blank line after the package line, and one
    // before the code that follows.
    const blank = !imports.length && at > 0 ? [""] : [];
    const gap = !imports.length && lines[at] !== "" ? [""] : [];
    lines.splice(at, 0, ...blank, `import ${path}`, ...gap);
    for (const l of imports) if (l.i >= at) l.i += 1 + blank.length + gap.length;
    imports.push({ line: `import ${path}`, i: at + blank.length, path });
    imports.sort((a, b) => a.i - b.i);
  }
  return lines.join("\n");
}

/**
 * Adds test tags to the Compose UI in a Kotlin source file.
 *
 * @param {string} content - The Kotlin source.
 * @param {object} config - prefix, idStrategy, excludeTags, includeTags.
 * @returns {Promise<string>} - The updated source.
 */
export async function processKotlin(content, config = {}) {
  if (!/@Composable\b/.test(content)) return content;
  const parser = await getParser();
  const tree = parser.parse(content);
  let out = content;
  try {
    const exclude = new Set(config.excludeTags || []);
    const controls = new Set(
      [...CONTROLS, ...(config.includeTags || [])].filter((n) => !exclude.has(n))
    );

    const existing = [...content.matchAll(/\.testTag\(\s*"([^"$]+)"\s*\)/g)].map((m) => m[1]);
    const makeId = createIdFactory(config, existing);

    const inserts = [];
    walk(tree.rootNode, (node) => {
      const call = asCall(node);
      if (!call || !controls.has(call.name)) return;
      if (call.outer.hasError) return;
      const modifier = argumentsOf(call.args).find(
        (a) => a.name === "modifier" || (!a.name && /^[Mm]odifier\b/.test(a.value?.text ?? ""))
      );
      if (/\.testTag\(/.test(modifier?.value?.text ?? "")) return;
      if (!inTaggableContext(call, controls)) return;

      const tag = JSON.stringify(makeId([call.name, describe(call, content)]));
      const insert = tagInsertion(content, call, tag);
      if (insert) inserts.push(insert);
    });
    if (!inserts.length) return content;

    for (const { at, text } of inserts.sort((a, b) => b.at - a.at)) {
      out = out.slice(0, at) + text + out.slice(at);
    }
    const needed = [IMPORTS.testTag];
    if (inserts.some((i) => i.text.includes("Modifier.testTag"))) needed.push(IMPORTS.Modifier);
    return addImports(out, needed);
  } finally {
    tree.delete();
  }
}

/**
 * @param {string} filePath - Full path to a .kt file.
 * @param {object} config - iDomatic config.
 * @param {boolean} dry - If true, does not write changes back to disk.
 * @returns {Promise<boolean>} - True if the file would be (or was) updated.
 */
export default async function parseKotlin(filePath, config, dry = false) {
  const original = fs.readFileSync(filePath, "utf-8");
  const updated = await processKotlin(original, config);
  if (updated === original) return false;
  if (!dry) fs.writeFileSync(filePath, updated);
  return true;
}
