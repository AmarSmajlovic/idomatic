import fs from "fs";
import { fileURLToPath } from "url";
import { Parser, Language } from "web-tree-sitter";
import { createIdFactory } from "./idGen.js";

/**
 * Flutter support: adds `key: const Key("…")` to widgets in `build` methods,
 * so widget and integration tests can use `find.byKey(const Key("…"))`.
 *
 * Only controls get a key. Two siblings with the same key make Flutter throw
 * "Duplicate keys found", so widgets that one line of code repeats (`for`
 * elements, `.map(...)`, `itemBuilder:`) and helper methods that may be
 * called twice are left alone.
 */
export const CONTROLS = [
  // Material buttons
  "ElevatedButton", "FilledButton", "TextButton", "OutlinedButton", "IconButton",
  "FloatingActionButton", "PopupMenuButton", "MenuItemButton", "BackButton", "CloseButton",
  // Input
  "TextField", "TextFormField", "Checkbox", "Switch", "Radio", "Slider", "RangeSlider",
  "CheckboxListTile", "SwitchListTile", "RadioListTile", "SegmentedButton", "SearchBar",
  "Chip", "ActionChip", "FilterChip", "ChoiceChip", "InputChip",
  // Content
  "Text", "SelectableText", "RichText", "Image", "Icon", "ListTile", "InkWell",
  "GestureDetector", "Tab", "NavigationDestination",
  // Cupertino
  "CupertinoButton", "CupertinoTextField", "CupertinoSwitch", "CupertinoSlider",
  "CupertinoCheckbox", "CupertinoListTile",
];

// A closure passed here builds many widgets from one line: every widget in
// it would get the same key.
const REPEATING_METHODS = new Set(["map", "expand", "generate", "mapIndexed", "expandIndexed"]);
const REPEATING_ARGS = new Set(["itemBuilder", "separatorBuilder", "indexedItemBuilder"]);
const REPEATING_CALLS = new Set(["SliverChildBuilderDelegate"]);

const NAME_ARGS = ["semanticLabel", "semanticsLabel", "tooltip"];
const LABEL_ARGS = ["label", "title", "child", "text", "content"];

let parserPromise;
function getParser() {
  parserPromise ??= (async () => {
    await Parser.init();
    const wasm = fileURLToPath(new URL("./grammar/tree-sitter-dart.wasm", import.meta.url));
    const parser = new Parser();
    parser.setLanguage(await Language.load(wasm));
    return parser;
  })();
  return parserPromise;
}

const argumentPartOf = (selector) =>
  selector?.type === "selector" ? selector.namedChildren.find((c) => c.type === "argument_part") : null;

const argumentsIn = (part) => part?.namedChildren.find((c) => c.type === "arguments") ?? null;

/** `.rich` in `Text.rich(...)`, as a selector node. */
const isNamedConstructor = (selector) =>
  selector?.type === "selector" &&
  selector.namedChildren.some((c) => c.type === "unconditional_assignable_selector");

/**
 * A constructor call, in either shape the grammar gives:
 * `const Text('a')` / `new Text('a')` is one node; `Text('a')` is an
 * identifier followed by selector siblings.
 */
function asCall(node) {
  if (node.type === "const_object_expression" || node.type === "new_expression") {
    const type = node.namedChildren.find((c) => c.type === "type_identifier");
    const args = node.namedChildren.find((c) => c.type === "arguments");
    if (type && args) return { name: type.text, node, args, start: node.startIndex };
    return null;
  }
  if (node.type !== "identifier" || !/^[A-Z]/.test(node.text)) return null;
  const prev = node.previousSibling;
  if (prev && (prev.type === "selector" || prev.type === "." || prev.type === "identifier")) return null;
  let next = node.nextSibling;
  if (isNamedConstructor(next)) next = next.nextSibling;
  const args = argumentsIn(argumentPartOf(next));
  if (!args) return null;
  return { name: node.text, node, args, start: node.startIndex };
}

function namedArgs(args) {
  const out = new Map();
  for (const arg of args.namedChildren) {
    if (arg.type !== "named_argument") continue;
    const label = arg.namedChildren.find((c) => c.type === "label");
    const name = label?.namedChildren.find((c) => c.type === "identifier")?.text;
    if (name) out.set(name, arg);
  }
  return out;
}

const positionalArgs = (args) => args.namedChildren.filter((c) => c.type === "argument");

/** The fixed text of a string literal: 'Hi $name' reads as "Hi". */
function staticString(node) {
  const literal =
    node?.type === "string_literal" ? node : node?.namedChildren?.find((c) => c.type === "string_literal");
  if (!literal) return "";
  let text = "";
  let at = literal.startIndex;
  const source = literal.text;
  for (const child of literal.namedChildren) {
    if (child.type !== "template_substitution") continue;
    text += source.slice(at - literal.startIndex, child.startIndex - literal.startIndex) + " ";
    at = child.endIndex;
  }
  text += source.slice(at - literal.startIndex);
  return text
    .replace(/^r?('''|"""|'|")/, "")
    .replace(/('''|"""|'|")$/, "")
    .trim();
}

function walk(node, visit) {
  if (visit(node) === false) return;
  for (const child of node.namedChildren) walk(child, visit);
}

/** First string in a Text-like call somewhere inside `node`. */
function textInside(node) {
  let found = "";
  walk(node, (n) => {
    if (found) return false;
    const call = asCall(n);
    if (call && /^(Text|SelectableText|Tab|Tooltip)$/.test(call.name)) {
      const first = positionalArgs(call.args)[0];
      found = staticString(first) || staticString(namedArgs(call.args).get("text"));
      if (found) return false;
    }
  });
  return found;
}

function describe(call, source) {
  const named = namedArgs(call.args);

  for (const key of NAME_ARGS) {
    const text = staticString(named.get(key));
    if (text) return text;
  }

  // Text('Log in'), Image.asset('assets/logo.png')
  const first = staticString(positionalArgs(call.args)[0]);
  if (first) {
    return call.name === "Image" ? first.replace(/^.*\//, "").replace(/\.\w+$/, "") : first;
  }

  // TextField(decoration: InputDecoration(labelText: 'Email'))
  const decoration = named.get("decoration") ?? named.get("placeholder");
  if (decoration) {
    if (decoration === named.get("placeholder")) {
      const text = staticString(decoration);
      if (text) return text;
    }
    let text = "";
    walk(decoration, (n) => {
      if (text) return false;
      const call = asCall(n);
      if (!call) return;
      const inner = namedArgs(call.args);
      text = staticString(inner.get("labelText")) || staticString(inner.get("hintText"));
    });
    if (text) return text;
  }

  // ElevatedButton(child: Text('Log in')), ListTile(title: Text('Wi-Fi'))
  for (const key of LABEL_ARGS) {
    const arg = named.get(key);
    const text = arg && (staticString(arg) || textInside(arg));
    if (text) return text;
  }

  // Icon(Icons.add), IconButton(icon: Icon(Icons.delete))
  const icon = /\b(?:Icons|CupertinoIcons)\.(\w+)/.exec(source.slice(call.args.startIndex, call.args.endIndex));
  if (icon) return icon[1].replace(/_/g, "-");

  // TextField(controller: _emailController)
  const controller = named.get("controller")?.text.replace(/^controller:\s*/, "");
  const m = /^(?:\w+\.)*_?(\w+?)(?:Controller|Ctrl)?$/.exec(controller ?? "");
  if (m) return m[1];
  return "";
}

/** True inside `const [...]`, `const Foo(...)` and the like. */
function inConstContext(node) {
  for (let n = node; n; n = n.parent) {
    if (n.type === "const_object_expression") return true;
    if (
      (n.type === "list_literal" || n.type === "set_or_map_literal") &&
      n.children.some((c) => c.type === "const_builtin")
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Whether a closure builds many widgets from one line: `.map((x) => ...)`,
 * `List.generate(n, (i) => ...)`, `itemBuilder: (context, i) => ...`.
 */
function isRepeatingClosure(fn) {
  const holder = fn.parent;
  if (holder?.type === "named_argument") {
    const name = holder.namedChildren.find((c) => c.type === "label")?.namedChildren[0]?.text;
    return REPEATING_ARGS.has(name);
  }
  if (holder?.type !== "argument") return false;
  const args = holder.parent;
  const selector = args?.parent?.parent; // arguments < argument_part < selector
  if (args?.parent?.type !== "argument_part") {
    // const/new expression: `SliverChildBuilderDelegate((c, i) => ...)`
    const owner = args?.parent && asCall(args.parent);
    return Boolean(owner && REPEATING_CALLS.has(owner.name));
  }
  const before = selector?.previousSibling;
  const method = before?.namedChildren
    ?.find((c) => c.type === "unconditional_assignable_selector" || c.type === "conditional_assignable_selector")
    ?.namedChildren.find((c) => c.type === "identifier")?.text;
  if (method && REPEATING_METHODS.has(method)) return true;
  return before?.type === "identifier" && REPEATING_CALLS.has(before.text);
}

/** The call whose argument list this is. */
function ownerOf(args) {
  const parent = args.parent;
  if (parent?.type === "const_object_expression" || parent?.type === "new_expression") {
    return asCall(parent);
  }
  if (parent?.type !== "argument_part") return null;
  let prev = parent.parent?.previousSibling; // selector < argument_part
  if (isNamedConstructor(prev)) prev = prev.previousSibling;
  return prev ? asCall(prev) : null;
}

/**
 * A widget gets a key only inside a `build` method, outside anything that
 * repeats it. A helper like `Widget _row(String s)` can be called twice in
 * the same Column, which would give two siblings the same key.
 */
function inTaggableContext(node, widgets) {
  // Past a closure (`onPressed: () => showDialog(...)`) a widget is its own
  // thing again, not part of the control around it.
  let inClosure = false;
  for (let n = node.parent; n; n = n.parent) {
    // Inside a control's label (`ElevatedButton(child: Text('Log in'))`):
    // the control has the key; its label doesn't need one.
    if (n.type === "arguments" && !inClosure) {
      const owner = ownerOf(n);
      if (owner && owner.node.id !== node.id && widgets.has(owner.name)) return false;
    }
    if (n.type === "function_expression") inClosure = true;
    if (n.type === "ERROR" || n.isMissing) return false;
    if (n.type === "for_element") return false;
    if (n.type === "function_expression" && isRepeatingClosure(n)) return false;
    if (n.type === "function_body") {
      const signature = n.previousSibling;
      const fn =
        signature?.type === "method_signature"
          ? signature.namedChildren.find((c) => c.type === "function_signature")
          : signature?.type === "function_signature"
            ? signature
            : null;
      return fn?.childForFieldName("name")?.text === "build";
    }
  }
  return false;
}

function lineIndent(content, index) {
  const start = content.lastIndexOf("\n", index - 1) + 1;
  return /^[ \t]*/.exec(content.slice(start))[0];
}

const onOwnLine = (content, index) => /(^|\n)[ \t]*$/.test(content.slice(0, index));

/** Where `key: …` goes: first among named arguments, so `child:` stays last. */
function keyInsertion(content, args, keyArg) {
  const firstNamed = args.namedChildren.find((c) => c.type === "named_argument");
  if (firstNamed) {
    if (onOwnLine(content, firstNamed.startIndex)) {
      return { at: firstNamed.startIndex, text: `${keyArg},\n${lineIndent(content, firstNamed.startIndex)}` };
    }
    return { at: firstNamed.startIndex, text: `${keyArg}, ` };
  }
  const close = args.lastChild; // ")"
  const before = close.previousSibling;
  const positional = positionalArgs(args);
  if (!positional.length) return { at: close.startIndex, text: keyArg };
  if (before?.type === ",") {
    if (onOwnLine(content, close.startIndex)) {
      const last = positional[positional.length - 1];
      return { at: before.endIndex, text: `\n${lineIndent(content, last.startIndex)}${keyArg},` };
    }
    return { at: before.endIndex, text: ` ${keyArg}` };
  }
  return { at: close.startIndex, text: `, ${keyArg}` };
}

/**
 * Adds keys to the Flutter widgets in a Dart source file.
 *
 * @param {string} content - The Dart source.
 * @param {object} config - prefix, idStrategy, excludeTags, includeTags.
 * @returns {Promise<string>} - The updated source.
 */
export async function processDart(content, config = {}) {
  const parser = await getParser();
  const tree = parser.parse(content);
  try {
    const exclude = new Set(config.excludeTags || []);
    const widgets = new Set(
      [...CONTROLS, ...(config.includeTags || [])].filter((n) => !exclude.has(n))
    );

    // Keys already in the file, so new ones never collide.
    const existing = [];
    for (const m of content.matchAll(/\bkey:\s*(?:const\s+)?(?:Value)?Key(?:<String>)?\(\s*(['"])([^'"]+)\1\s*\)/g)) {
      existing.push(m[2]);
    }
    const makeId = createIdFactory(config, existing);

    const inserts = [];
    walk(tree.rootNode, (node) => {
      const call = asCall(node);
      if (!call || !widgets.has(call.name)) return;
      if (call.args.hasError || namedArgs(call.args).has("key")) return;
      if (!inTaggableContext(node, widgets)) return;

      const id = makeId([call.name, describe(call, content)]);
      const quoted = `'${id.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`;
      const keyArg = `key: ${inConstContext(call.args) ? "" : "const "}Key(${quoted})`;
      inserts.push(keyInsertion(content, call.args, keyArg));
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

// Generated code is rewritten by its generator; edits there would be lost.
const GENERATED = /\.(g|freezed|gr|config|mocks)\.dart$/;

/**
 * @param {string} filePath - Full path to a .dart file.
 * @param {object} config - iDomatic config.
 * @param {boolean} dry - If true, does not write changes back to disk.
 * @returns {Promise<boolean>} - True if the file would be (or was) updated.
 */
export default async function parseDart(filePath, config, dry = false) {
  if (GENERATED.test(filePath)) return false;
  const original = fs.readFileSync(filePath, "utf-8");
  const updated = await processDart(original, config);
  if (updated === original) return false;
  if (!dry) fs.writeFileSync(filePath, updated);
  return true;
}
