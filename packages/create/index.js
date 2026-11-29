#!/usr/bin/env node
import prompts from "prompts";
import { execSync } from "child_process";
import { detectPackageManagerFallback } from "./utils/index.js";
import initConfig from "./lib/initConfig.js";
import { parsersFor } from "./helpers/index.js";

console.log("✨ Welcome to idomatic setup!");

const framework = await initConfig();
console.log(framework);

const res = await prompts([
  {
    type: "toggle",
    name: "installParsers",
    message: "Install the correct parser for your project?",
    initial: true,
    active: "yes",
    inactive: "no",
  },
]);

// Detect package manager
const pkg = detectPackageManagerFallback();

// Install parser if opted-in
if (res.installParsers) {
  const parsers = parsersFor(framework).join(" ");
  const installParserCmd = {
    npm: `npm install ${parsers} --save-dev`,
    yarn: `yarn add ${parsers} --dev`,
    pnpm: `pnpm add -D ${parsers}`,
    bun: `bun add -d ${parsers}`,
  }[pkg];

  console.log(`📦 Installing ${parsers} with ${pkg}...`);
  execSync(installParserCmd, { stdio: "inherit" });
}

// Install core package (always install it)
const installCoreCmd = {
  npm: `npm install @idomatic/core --save-dev`,
  yarn: `yarn add @idomatic/core --dev`,
  pnpm: `pnpm add -D @idomatic/core`,
  bun: `bun add -d @idomatic/core`,
}[pkg];

console.log(`📦 Installing @idomatic/core with ${pkg}...`);
execSync(installCoreCmd, { stdio: "inherit" });

if (["swiftui", "flutter", "compose"].includes(framework)) {
  console.log("ℹ️  idomatic runs on Node. Add node_modules/ to your .gitignore.");
}

console.log("🎉 You're ready to run: npx idomatic scan --dry");
