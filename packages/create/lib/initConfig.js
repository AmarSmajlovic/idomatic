import fs from "fs";
import path from "path";
import prompts from "prompts";
import defaultConfigs from "../helpers/index.js";

async function initConfig() {
  const { framework } = await prompts([
    {
      type: "select",
      name: "framework",
      message: "Which framework are you using?",
      choices: [
        { title: "React (JS/TSX)", value: "js" },
        { title: "React Native", value: "react-native" },
        { title: "SolidJS", value: "solid" },
        { title: "SwiftUI (iOS / macOS)", value: "swiftui" },
        { title: "Flutter", value: "flutter" },
        { title: "Jetpack Compose (Android / Multiplatform)", value: "compose" },
        { title: "Lit / Web Components", value: "lit" },
        { title: "Angular", value: "angular" },
        { title: "HTML / Vue", value: "html" },
        { title: "Svelte", value: "svelte" },
        { title: "Astro", value: "astro" },
        { title: "Handlebars / Ember", value: "handlebars" },
        { title: "Laravel Blade", value: "blade" },
        { title: "Twig (Symfony)", value: "twig" },
        { title: "Django / Jinja / Nunjucks", value: "jinja" },
        { title: "Ruby on Rails (ERB)", value: "erb" },
        { title: "EJS", value: "ejs" },
        { title: "ASP.NET Razor / Blazor", value: "razor" },
        { title: "MDX", value: "mdx" },
        { title: "Pug", value: "pug" },
      ],
    },
  ]);

  const config = defaultConfigs[framework];

  // Write the config to .idomaticsrc.json in the current working directory
  const configFilePath = path.join(process.cwd(), ".idomatic.config.json");
  fs.writeFileSync(configFilePath, JSON.stringify(config, null, 2));

  console.log(`Configuration file created at ${configFilePath}`);
  return framework;
}

export default initConfig;
