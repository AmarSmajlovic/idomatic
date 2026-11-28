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
};

export const parserFor = (framework) =>
  framework === "js" || framework === "solid"
    ? "@idomatic/parser-js"
    : "@idomatic/parser-html";

export default defaultConfigs;
