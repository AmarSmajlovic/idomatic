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
  flutter: {
    ...base,
    // Written as key: const Key('…'); attributeName is not used.
    attributeName: "key",
    // Widgets to skip (e.g. "Text"), and your own widgets to key as well.
    excludeTags: [],
    includeTags: [],
    includeExtensions: ["dart"],
    // Tests, build output and the platform folders hold no app widgets.
    excludeFiles: [
      "node_modules", "build", ".dart_tool", "test", "integration_test",
      "android", "ios", "macos", "linux", "windows", "web",
    ],
  },
  compose: {
    ...base,
    // Written as Modifier.testTag("…"); attributeName is not used.
    attributeName: "testTag",
    // Composables to skip (e.g. "Text"), and your own composables to tag as well.
    excludeTags: [],
    includeTags: [],
    includeExtensions: ["kt"],
    excludeFiles: ["node_modules", "**/build", "**/.gradle", ".idea"],
  },
};

const HTML = "@idomatic/parser-html";
const JS = "@idomatic/parser-js";

const PARSERS = {
  js: [JS],
  solid: [JS],
  lit: [JS],
  "react-native": [JS],
  angular: [HTML, JS],
  swiftui: ["@idomatic/parser-swift"],
  flutter: ["@idomatic/parser-dart"],
  compose: ["@idomatic/parser-kotlin"],
};

/** The parser package(s) a framework needs. */
export const parsersFor = (framework) => PARSERS[framework] ?? [HTML];

export default defaultConfigs;
