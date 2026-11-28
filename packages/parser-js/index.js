import fs from "fs";
import { parse, print, types } from "recast";
import { createRequire } from "module";
import MagicString from "magic-string";
import { createIdFactory } from "./idGen.js";
import { processTemplate, existingIdsIn } from "./markup/index.js";
import { maskBalanced } from "./markup/mask.js";

const require = createRequire(import.meta.url);
const b = types.builders;

// Attributes that describe an element well, in priority order.
const DESCRIPTIVE_ATTRS = [
  "aria-label",
  "accessibilityLabel", // React Native
  "name",
  "placeholder",
  "alt",
  "title",
  "label",
  "role",
  "type",
];

function getTagName(nameNode) {
  if (!nameNode) return "el";
  if (nameNode.type === "JSXIdentifier") return nameNode.name;
  if (nameNode.type === "JSXMemberExpression") {
    return nameNode.property?.name || "el";
  }
  return "el";
}

function getStringAttr(attributes, attrName) {
  const attr = attributes.find(
    (a) => a.type === "JSXAttribute" && a.name?.name === attrName
  );
  const value = attr?.value;
  if (value?.type === "StringLiteral" || value?.type === "Literal") {
    return typeof value.value === "string" ? value.value : "";
  }
  return "";
}

function getTextContent(el) {
  for (const child of el?.children || []) {
    if (child.type === "JSXText") {
      const text = child.value.trim();
      if (text) return text;
    }
  }
  return "";
}

function describe(opening, el) {
  for (const name of DESCRIPTIVE_ATTRS) {
    const value = getStringAttr(opening.attributes, name);
    if (value) return value;
  }
  return getTextContent(el);
}

const parseCode = (code) =>
  parse(code, { parser: require("recast/parsers/babel-ts") });

// `${...}` inside a template: never scanned. A nested html`` template in
// there is found and processed on its own.
const maskExpressions = (c) => maskBalanced(c, /\$(?=\{)/);

function isComponentDecorator(decorator) {
  const callee = decorator.expression?.callee;
  return callee?.type === "Identifier" && callee.name === "Component";
}

/**
 * Markup that lives inside JS strings: Lit `html`/`svg` tagged templates and
 * Angular `@Component({ template })`. Returns the source range of each
 * template's contents and the quote to use for new attribute values.
 */
function findTemplates(ast) {
  const templates = [];
  const inner = (node) => ({ start: node.start + 1, end: node.end - 1 });

  function checkClass(path) {
    for (const decorator of path.node.decorators || []) {
      if (!isComponentDecorator(decorator)) continue;
      const options = decorator.expression.arguments?.[0];
      for (const prop of options?.properties || []) {
        const key = prop.key?.name ?? prop.key?.value;
        const value = prop.value;
        if (key !== "template") continue;
        if (value?.type === "TemplateLiteral") {
          templates.push({ ...inner(value), quote: '"' });
        } else if (value?.type === "StringLiteral") {
          const delimiter = value.extra?.raw?.[0];
          templates.push({ ...inner(value), quote: delimiter === '"' ? "'" : '"' });
        }
      }
    }
    this.traverse(path);
  }

  types.visit(ast, {
    visitTaggedTemplateExpression(path) {
      const { tag, quasi } = path.node;
      if (tag.type === "Identifier" && (tag.name === "html" || tag.name === "svg")) {
        templates.push({ ...inner(quasi), quote: '"' });
      }
      this.traverse(path);
    },
    visitClassDeclaration: checkClass,
    visitClassExpression: checkClass,
  });
  return templates;
}

/**
 * @param {string} filePath - Full path to file
 * @param {object} config - iDomatic config
 * @param {boolean} dry - Whether to skip writing to disk
 * @returns {boolean} - True if the file would be (or was) updated
 */
export default function parseJS(filePath, config, dry = false) {
  const original = fs.readFileSync(filePath, "utf-8");
  const attributeName = config.attributeName;
  const tagsToExclude = config.excludeTags || [];

  let ast = parseCode(original);

  // Collect ids already present (JSX and templates) so new ids never collide.
  const existingIds = [];
  types.visit(ast, {
    visitJSXOpeningElement(path) {
      const value = getStringAttr(path.node.attributes, attributeName);
      if (value) existingIds.push(value);
      this.traverse(path);
    },
  });
  const templates = findTemplates(ast);
  for (const t of templates) {
    existingIds.push(
      ...existingIdsIn(original.slice(t.start, t.end), config, maskExpressions)
    );
  }

  const makeId = createIdFactory(config, existingIds);

  // Templates first, as plain text edits on the source.
  let code = original;
  if (templates.length) {
    const ms = new MagicString(original);
    for (const t of templates) {
      processTemplate(original.slice(t.start, t.end), config, {
        mask: maskExpressions,
        makeId,
        quote: t.quote,
        target: { ms, offset: t.start },
      });
    }
    code = ms.toString();
    if (code !== original) ast = parseCode(code);
  }

  // Then JSX, through the AST.
  let jsxChanged = false;
  types.visit(ast, {
    visitJSXOpeningElement(path) {
      const opening = path.node;
      const tag = getTagName(opening.name);

      // A Fragment renders no element and only accepts `key`.
      if (tagsToExclude.includes(tag) || tag === "Fragment") {
        // Still visit JSX passed through props, e.g. fallback={<p>...</p>}.
        this.traverse(path);
        return;
      }

      const hasId = opening.attributes.some(
        (attr) => attr.name?.name === attributeName
      );

      if (!hasId) {
        const descriptor = describe(opening, path.parent.node);
        const idValue = makeId([tag, descriptor]);
        opening.attributes.push(
          b.jsxAttribute(
            b.jsxIdentifier(attributeName),
            b.stringLiteral(idValue)
          )
        );
        jsxChanged = true;
      }

      this.traverse(path);
    },
  });

  const output = jsxChanged ? print(ast).code : code;
  const changed = output !== original;
  if (changed && !dry) {
    fs.writeFileSync(filePath, output);
  }

  return changed;
}
