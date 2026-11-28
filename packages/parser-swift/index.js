import fs from "fs";
import { fileURLToPath } from "url";
import { Parser, Language } from "web-tree-sitter";
import { createIdFactory } from "./idGen.js";

/**
 * SwiftUI support: adds `.accessibilityIdentifier("…")` to the end of a
 * control's modifier chain, so XCUITest can find it with
 * `app.buttons["button-log-in"]`.
 *
 * Only controls get an identifier. On a container (VStack, List, Form...)
 * SwiftUI passes the identifier down to every child, and tests can no longer
 * tell them apart.
 */
export const CONTROLS = [
  "Button",
  "Text",
  "TextField",
  "SecureField",
  "TextEditor",
  "Toggle",
  "Picker",
  "Slider",
  "Stepper",
  "DatePicker",
  "ColorPicker",
  "Image",
  "Label",
  "Link",
  "NavigationLink",
  "Menu",
  "ShareLink",
  "ProgressView",
];

// What names a control when it has no string title, in order: a `label:`
// closure, then the trailing closure for controls whose trailing closure is
// the label (`Toggle(isOn: $x) { Text("Wi-Fi") }`).
const TRAILING_LABEL = new Set(["Toggle", "Link", "ShareLink", "ColorPicker"]);

// Arguments that bind a control to state; `$email` names a TextField "email".
const BINDING_ARGS = ["text", "isOn", "selection", "value"];

const MODIFIER = "accessibilityIdentifier";

let parserPromise;
function getParser() {
  parserPromise ??= (async () => {
    await Parser.init();
    const wasm = fileURLToPath(new URL("./grammar/tree-sitter-swift.wasm", import.meta.url));
    const parser = new Parser();
    parser.setLanguage(await Language.load(wasm));
    return parser;
  })();
  return parserPromise;
}

const same = (a, b) => a && b && a.id === b.id;

function calleeName(call) {
  const callee = call.child(0);
  return callee?.type === "simple_identifier" ? callee.text : null;
}

function callSuffix(call) {
  return call.children.find((c) => c.type === "call_suffix") ?? null;
}

/** `(label, value)` for each argument in `Foo(a, b: c)`. */
function argumentsOf(call) {
  const list = callSuffix(call)?.children.find((c) => c.type === "value_arguments");
  if (!list) return [];
  return list.namedChildren
    .filter((c) => c.type === "value_argument")
    .map((arg) => ({
      label: arg.childForFieldName("name")?.text ?? null,
      value: arg.childForFieldName("value"),
    }));
}

/** Trailing closures, each with its label (`null` for the first one). */
function closuresOf(call) {
  const suffix = callSuffix(call);
  if (!suffix) return [];
  const out = [];
  for (let i = 0; i < suffix.childCount; i++) {
    const child = suffix.child(i);
    if (child.type !== "lambda_literal") continue;
    const colon = child.previousSibling;
    const label = colon?.type === ":" ? colon.previousSibling?.text ?? null : null;
    out.push({ label, node: child });
  }
  return out;
}

/**
 * The fixed text of a string literal: "Hi \(name)" reads as "Hi". Returns
 * null for anything that is not a string literal.
 */
function staticString(node) {
  if (node?.type !== "line_string_literal") return null;
  let text = "";
  for (const child of node.namedChildren) {
    if (child.type === "line_str_text") text += child.text;
    else if (child.type === "str_escaped_char") text += child.text.replace(/^\\/, "");
  }
  return text.trim() || null;
}

/**
 * The modifiers applied to a view, innermost first, and the node that ends
 * the chain. `ok` is false when the chain has something other than method
 * calls in it.
 */
function chainOf(call) {
  const modifiers = [];
  let end = call;
  for (;;) {
    const nav = end.parent;
    if (nav?.type !== "navigation_expression" || !same(nav.childForFieldName("target"), end)) break;
    const name = nav.childForFieldName("suffix")?.childForFieldName("suffix")?.text ?? "";
    const outer = nav.parent;
    if (outer?.type !== "call_expression" || !same(outer.child(0), nav)) {
      return { end: nav, modifiers, ok: false };
    }
    modifiers.push({ name, call: outer, dot: nav.childForFieldName("suffix") });
    end = outer;
  }
  return { end, modifiers, ok: true };
}

function firstUnlabeledString(call) {
  for (const { label, value } of argumentsOf(call)) {
    if (label) continue;
    const text = staticString(value);
    if (text) return text;
  }
  return "";
}

/** The visible title of a Text, Label or Image call, if it is a literal. */
function titleOf(call) {
  const name = calleeName(call);
  if (name === "Text" || name === "Label") return firstUnlabeledString(call);
  if (name === "Image") {
    for (const { label, value } of argumentsOf(call)) {
      if (label === null || label === "systemName") {
        const text = staticString(value);
        if (text) return text;
      }
    }
  }
  return "";
}

/** The first Text/Label/Image title inside a closure. */
function titleInside(node) {
  if (node.type === "call_expression") {
    const title = titleOf(node);
    if (title) return title;
  }
  for (const child of node.namedChildren) {
    const title = titleInside(child);
    if (title) return title;
  }
  return "";
}

function describe(call, name, modifiers) {
  // 1. An explicit accessibility label.
  for (const m of modifiers) {
    if (m.name !== "accessibilityLabel") continue;
    const text = firstUnlabeledString(m.call);
    if (text) return text;
  }

  // 2. The control's own title: Button("Log in"), Image(systemName: "gear").
  const own = name === "Image" ? titleOf(call) : firstUnlabeledString(call);
  if (own) return own;
  const icon = argumentsOf(call).find((a) => a.label === "systemImage");
  const iconName = staticString(icon?.value);

  // 3. A label closure: Button { } label: { Label("Forgot password", …) }.
  const closures = closuresOf(call);
  const args = argumentsOf(call);
  let label = closures.find((c) => c.label === "label")?.node;
  if (!label && closures.length && closures[0].label === null) {
    const trailingIsLabel =
      TRAILING_LABEL.has(name) ||
      (name === "Button" && args.some((a) => a.label === "action")) ||
      (name === "NavigationLink" && args.some((a) => a.label === "destination" || a.label === "value"));
    if (trailingIsLabel) label = closures[0].node;
  }
  if (label) {
    const title = titleInside(label);
    if (title) return title;
  }
  if (iconName) return iconName;

  // 4. The state it is bound to: TextField("", text: $email) → "email".
  for (const key of BINDING_ARGS) {
    const arg = args.find((a) => a.label === key);
    const m = /^\$(?:[\w]+\.)*([\w]+)$/.exec(arg?.value?.text ?? "");
    if (m) return m[1];
  }
  return "";
}

/**
 * Where a control may get an identifier. Returns false when the control is
 * inside a preview, inside a parse error, or inside another control (whose
 * label SwiftUI merges into one element anyway).
 */
function inTaggableContext(call, controls) {
  const path = [call];
  for (let node = call.parent; node; node = node.parent) {
    if (node.type === "ERROR" || node.isMissing) return false;
    if (node.type === "macro_invocation") return false; // #Preview { }
    if (node.type === "property_declaration" && node.childForFieldName("name")?.text === "previews") {
      return false; // PreviewProvider
    }
    if (node.type === "call_expression" && controls.has(calleeName(node))) {
      if (!isSeparateContent(node, path)) return false;
    }
    path.unshift(node);
  }
  return true;
}

/**
 * Inside another control, two places hold views of their own: a Menu's items
 * and a NavigationLink's destination screen. `path` runs from the outer
 * control's child down to the view being tagged.
 */
function isSeparateContent(control, path) {
  const name = calleeName(control);
  if (name !== "Menu" && name !== "NavigationLink") return false;
  const [suffix, part, arg] = path;
  if (suffix?.type !== "call_suffix") return false; // inside the callee or a modifier

  let label = null;
  if (part?.type === "lambda_literal") {
    const colon = part.previousSibling;
    label = colon?.type === ":" ? colon.previousSibling?.text ?? null : null;
  } else if (part?.type === "value_arguments" && arg?.type === "value_argument") {
    label = arg.childForFieldName("name")?.text ?? null;
  } else {
    return false;
  }

  if (name === "Menu") return label === null || label === "content";
  // NavigationLink("Title") { Destination() } or (destination: …) { label }
  if (label === "destination") return true;
  const hasDestinationArg = argumentsOf(control).some((a) => a.label === "destination" || a.label === "value");
  return label === null && part.type === "lambda_literal" && !hasDestinationArg;
}

/**
 * The statement must be part of a view builder: a closure, or a `body`-like
 * property or function that returns `some View`. Anywhere else (a `Text`
 * concatenation, a `-> Text` function, an argument) adding a modifier would
 * change the type and break the build.
 */
function inViewBuilder(end) {
  let statement = end;
  if (end.parent?.type === "control_transfer_statement") statement = end.parent;
  if (statement.parent?.type !== "statements") return false;

  for (let node = statement.parent; node; node = node.parent) {
    if (node.type === "lambda_literal") return true;
    if (node.type === "computed_property" || node.type === "computed_getter") {
      const decl = node.type === "computed_property" ? node.parent : node.parent?.parent;
      const type = decl?.children.find((c) => c.type === "type_annotation")?.text ?? "";
      return /\bsome\s+View\b/.test(type);
    }
    if (node.type === "function_body") {
      const decl = node.parent;
      const arrow = decl?.children.findIndex((c) => c.type === "->") ?? -1;
      const type = arrow >= 0 ? decl.child(arrow + 1)?.text ?? "" : "";
      return /^some\s+View$/.test(type);
    }
  }
  return false;
}

function lineIndent(content, index) {
  const start = content.lastIndexOf("\n", index - 1) + 1;
  return /^[ \t]*/.exec(content.slice(start))[0];
}

function walk(node, visit) {
  visit(node);
  for (const child of node.namedChildren) walk(child, visit);
}

/**
 * Adds identifiers to the SwiftUI views in a Swift source file.
 *
 * @param {string} content - The Swift source.
 * @param {object} config - prefix, idStrategy, excludeTags, includeTags.
 * @returns {Promise<string>} - The updated source.
 */
export async function processSwift(content, config = {}) {
  const parser = await getParser();
  const tree = parser.parse(content);
  try {
    const exclude = new Set(config.excludeTags || []);
    const controls = new Set(
      [...CONTROLS, ...(config.includeTags || [])].filter((n) => !exclude.has(n))
    );

    // Identifiers already in the file, so new ones never collide.
    const existing = [];
    walk(tree.rootNode, (node) => {
      if (node.type !== "call_expression") return;
      const nav = node.child(0);
      if (nav?.type !== "navigation_expression") return;
      if (nav.childForFieldName("suffix")?.childForFieldName("suffix")?.text !== MODIFIER) return;
      const id = firstUnlabeledString(node);
      if (id) existing.push(id);
    });
    const makeId = createIdFactory(config, existing);
    const unit = /^\t/m.test(content) ? "\t" : "    ";

    const inserts = [];
    walk(tree.rootNode, (node) => {
      if (node.type !== "call_expression") return;
      const name = calleeName(node);
      if (!controls.has(name)) return;

      const { end, modifiers, ok } = chainOf(node);
      if (!ok || end.hasError) return;
      if (modifiers.some((m) => m.name === MODIFIER)) return;
      if (!inViewBuilder(end)) return;
      if (!inTaggableContext(node, controls)) return;

      const id = makeId([name, describe(node, name, modifiers)]);

      // Line the new modifier up with the last one that starts its own line.
      const last = [...modifiers].reverse().find((m) => {
        const before = content.slice(0, m.dot.startIndex);
        return /\n[ \t]*$/.test(before);
      });
      const modifier = `.${MODIFIER}(${JSON.stringify(id)})`;
      let text;
      if (last) {
        text = `\n${lineIndent(content, last.dot.startIndex)}${modifier}`;
      } else if (/(^|\n)[ \t]*$/.test(content.slice(0, node.startIndex))) {
        // After a closing brace on its own line, a modifier lines up with it:
        //   Toggle(isOn: $on) {
        //       Text("Wi-Fi")
        //   }
        //   .accessibilityIdentifier("toggle-wi-fi")
        const multiline = content.slice(node.startIndex, end.endIndex).includes("\n");
        text = `\n${lineIndent(content, node.startIndex)}${multiline ? "" : unit}${modifier}`;
      } else {
        // The view shares its line with other code: `{ Text(name) }`.
        text = modifier;
      }
      inserts.push({ at: end.endIndex, text });
    });

    let out = content;
    for (const { at, text } of inserts.sort((a, b) => b.at - a.at)) {
      out = out.slice(0, at) + text + out.slice(at);
    }
    return out;
  } finally {
    tree.delete();
  }
}

/**
 * @param {string} filePath - Full path to a .swift file.
 * @param {object} config - iDomatic config.
 * @param {boolean} dry - If true, does not write changes back to disk.
 * @returns {Promise<boolean>} - True if the file would be (or was) updated.
 */
export default async function parseSwift(filePath, config, dry = false) {
  const original = fs.readFileSync(filePath, "utf-8");
  const updated = await processSwift(original, config);
  if (updated === original) return false;
  if (!dry) fs.writeFileSync(filePath, updated);
  return true;
}
