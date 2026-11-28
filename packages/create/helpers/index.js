const base = {
  attributeName: "id",
  idStrategy: "semantic",
  prefix: "",
  excludeFiles: ["node_modules", "public"],
};

// Solid control-flow components render no DOM node of their own.
const SOLID_CONTROL_FLOW = [
  "For",
  "Index",
  "Show",
  "Switch",
  "Match",
  "Suspense",
  "ErrorBoundary",
  "Portal",
  "Dynamic",
];

const defaultConfigs = {
  js: {
    ...base,
    excludeTags: ["html", "head", "script"],
    includeExtensions: ["js", "jsx", "ts", "tsx"],
  },
  solid: {
    ...base,
    excludeTags: ["html", "head", "script", ...SOLID_CONTROL_FLOW],
    includeExtensions: ["jsx", "tsx"],
  },
  "react-native": {
    ...base,
    // React Native components take testID, not id.
    attributeName: "testID",
    excludeTags: [],
    includeExtensions: ["js", "jsx", "ts", "tsx"],
    excludeFiles: ["node_modules", "ios", "android", ".expo"],
  },
  lit: {
    ...base,
    excludeTags: ["html", "head", "script", "slot"],
    includeExtensions: ["js", "ts"],
  },
  angular: {
    ...base,
    excludeTags: ["html", "head", "script", "ng-container", "ng-template", "ng-content"],
    // External templates, plus inline `template:` in component files.
    includeExtensions: ["html", "component.ts"],
  },
  html: {
    ...base,
    excludeTags: ["html", "head", "script"],
    includeExtensions: ["html", "vue"],
  },
  svelte: {
    ...base,
    excludeTags: ["html", "head", "script"],
    includeExtensions: ["svelte"],
  },
  astro: {
    ...base,
    excludeTags: ["html", "head", "script"],
    includeExtensions: ["astro"],
  },
  blade: {
    ...base,
    excludeTags: ["html", "head", "script"],
    includeExtensions: ["blade.php"],
    excludeFiles: ["node_modules", "public", "vendor", "storage"],
  },
  twig: {
    ...base,
    excludeTags: ["html", "head", "script"],
    includeExtensions: ["twig"],
    excludeFiles: ["node_modules", "public", "vendor", "var"],
  },
  jinja: {
    ...base,
    excludeTags: ["html", "head", "script"],
    includeExtensions: ["html", "jinja", "jinja2", "j2", "njk"],
    excludeFiles: ["node_modules", "static", "venv", ".venv"],
  },
  erb: {
    ...base,
    excludeTags: ["html", "head", "script"],
    includeExtensions: ["erb"],
    excludeFiles: ["node_modules", "public", "vendor", "tmp"],
  },
  ejs: {
    ...base,
    excludeTags: ["html", "head", "script"],
    includeExtensions: ["ejs"],
  },
  razor: {
    ...base,
    excludeTags: ["html", "head", "script"],
    includeExtensions: ["cshtml", "razor"],
    excludeFiles: ["node_modules", "bin", "obj", "wwwroot"],
  },
  mdx: {
    ...base,
    excludeTags: ["html", "head", "script"],
    includeExtensions: ["mdx"],
  },
  pug: {
    ...base,
    excludeTags: ["html", "head", "script"],
    includeExtensions: ["pug"],
  },
  handlebars: {
    ...base,
    excludeTags: ["html", "head", "script"],
    includeExtensions: ["hbs", "handlebars", "gjs", "gts"],
  },
  swiftui: {
    ...base,
    // Written as .accessibilityIdentifier("…"); attributeName is not used.
    attributeName: "accessibilityIdentifier",
    // Views to skip (e.g. "Text"), and your own views to tag as well.
    excludeTags: [],
    includeTags: [],
    includeExtensions: ["swift"],
    excludeFiles: ["node_modules", "Pods", "Carthage", ".build", "DerivedData"],
  },
};

const JS_FRAMEWORKS = new Set(["js", "solid", "lit", "react-native"]);

/** The parser package(s) a framework needs. */
export const parsersFor = (framework) =>
  framework === "swiftui"
    ? ["@idomatic/parser-swift"]
    : framework === "angular"
    ? ["@idomatic/parser-html", "@idomatic/parser-js"]
    : JS_FRAMEWORKS.has(framework)
      ? ["@idomatic/parser-js"]
      : ["@idomatic/parser-html"];

export default defaultConfigs;
