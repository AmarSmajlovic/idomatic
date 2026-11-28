# Changelog

All notable changes to idomatic. This project follows [semantic versioning](https://semver.org).

## 1.6.0 — 2026-11-29

Native apps: SwiftUI, Flutter and Jetpack Compose. 1.5.0 was not published to npm on its own; this release includes it.

**Packages:** `@idomatic/core@1.6.0` · `@idomatic/create@1.5.0` · `@idomatic/parser-swift@1.0.0` (new) · `@idomatic/parser-dart@1.0.0` (new) · `@idomatic/parser-kotlin@1.0.0` (new) · `@idomatic/parser-js@1.3.1` · `@idomatic/parser-html@1.3.1`

### Added

- **SwiftUI** (`.swift`), in the new `@idomatic/parser-swift` package. Controls such as `Button`, `Text`, `TextField`, `Toggle`, `Picker`, `Image`, `NavigationLink` and `Menu` get `.accessibilityIdentifier("…")` at the end of their modifier chain, for XCUITest.
  - Containers (`VStack`, `List`, `Form`…) are skipped: SwiftUI passes a container's identifier to every child. Add your own views with the new `includeTags` option.
  - Names come from `.accessibilityLabel`, the title, a label closure, the system image or the bound state (`$email`).
  - Previews, views inside a control's label, and places where a modifier would change the type (`Text("a") + Text("b")`, a function returning `Text`) are left alone.
- **Flutter** (`.dart`), in the new `@idomatic/parser-dart` package. Widgets in `build` methods get `key: const Key('…')`, for `find.byKey`.
  - Widgets that one line repeats (`for`, `.map`, `List.generate`, `itemBuilder`) and helper methods are skipped, so Flutter never sees duplicate keys.
  - A control's label isn't keyed separately; `key` goes first so `child` stays last; `const` isn't repeated inside a `const` expression.
- **Jetpack Compose** (`.kt`), in the new `@idomatic/parser-kotlin` package. Composables get `Modifier.testTag("…")`, for `onNodeWithTag`.
  - An existing modifier is extended; otherwise `modifier = Modifier.testTag(…)` is added, with the imports.
  - A control's content and previews are skipped.
- **SwiftUI**, **Flutter** and **Jetpack Compose** choices in `npm init @idomatic`.
- The landing page shows the same screen on each platform: pick SwiftUI, Flutter or Compose to see the identifier and the test line it gets.

### Fixed

- Ids no longer drop accented letters: `Prijavi se — ćao` now gives `prijavi-se-cao`, not `prijavi-se-ao`. Existing ids are not renamed.

## 1.5.0 — 2026-11-28

Server templates, Lit, Angular inline templates, MDX, Pug and React Native.

**Packages:** `@idomatic/core@1.5.0` · `@idomatic/create@1.4.0` · `@idomatic/parser-js@1.3.0` · `@idomatic/parser-html@1.3.0`

### Added

- **Laravel Blade** (`.blade.php`) and plain **PHP** (`.php`, `.phtml`): `{{-- --}}`, `@php` blocks and `<?php ?>` are left alone; `<x-slot>` is skipped.
- **Twig** (`.twig`): `{# #}` comments are skipped.
- **Django, Jinja and Nunjucks** (`.jinja`, `.jinja2`, `.j2`, `.njk`, and `.html` files that use `{% %}`).
- **Rails ERB and EJS** (`.erb`, `.ejs`): everything between `<%` and `%>` is left alone.
- **ASP.NET Razor and Blazor** (`.cshtml`, `.razor`): C# blocks, conditions and directives such as `@model List<Product>` are left alone. Blazor components that would reject an unknown parameter are skipped.
- **Ember template tags** (`.gjs`, `.gts`): `<template>` blocks, with one set of ids per file.
- **MDX** (`.mdx`): JSX is tagged; code blocks, inline code, imports and links are not.
- **Pug** (`.pug`): ids are added as Pug attributes; `#id` shorthand counts as an existing id.
- **Lit**: `` html`...` `` and `` svg`...` `` templates in `.js`/`.ts`, nested ones included.
- **Angular inline templates**: the `template` of `@Component` in `.component.ts` files.
- **React Native**: a setup preset that writes `testID`; `accessibilityLabel` counts as a label.
- `npm init @idomatic` has presets for all of the above. The Angular preset installs both parsers.

### Fixed

- `<Fragment>` and `<React.Fragment>` no longer get an id. React warns about any prop on a Fragment other than `key`.
- `npm init @idomatic` crashed in pnpm projects: pnpm was detected but had no install command. It now uses `pnpm add -D`, and `bun.lock` is detected as Bun.
- An attribute value that is an expression (`title="@item.Name"`, `"${label}"`) is no longer used to build an id name.
- The docs claimed `idomatic scan --dry` exits with a non-zero code when files would change. It doesn't; the CI example now uses `--write` followed by `git diff --exit-code`.

## 1.4.0 — 2026-11-28

Svelte, Astro, Handlebars and SolidJS support, which the site listed as "coming soon".

**Packages:** `@idomatic/core@1.4.0` · `@idomatic/create@1.3.0` · `@idomatic/parser-js@1.2.0` · `@idomatic/parser-html@1.2.0`

### Added

- **Svelte** (`.svelte`): markup is tagged, `<script>`/`<style>` blocks are left alone, and `<svelte:head>`, `<svelte:*>` and `<slot>` are skipped.
- **Astro** (`.astro`): the `---` frontmatter is left alone; `<Fragment>` and `<slot>` are skipped.
- **Handlebars / Ember** (`.hbs`, `.handlebars`): mustaches inside tags (`{{#if x}}class="a"{{/if}}`) are handled, and expression values like `alt="{{name}}"` are never used as an id name.
- **SolidJS**: a `SolidJS` choice in `npm init @idomatic` that skips control-flow components (`<For>`, `<Show>`, `<Switch>`…), which render no DOM node.

### Fixed

- **HTML-like templates:** a `>` inside an attribute expression (`on:click={() => a > b}`) no longer ends the tag early, and markup-looking text inside `<script>`, `<style>` and HTML comments is no longer tagged.
- **Vue:** a bound attribute (`:id="x"`) now counts as an existing id, and template content containing `$&` is no longer mangled on write.
- **JSX:** elements passed through props (`fallback={<p>…</p>}`, `icon={<Icon />}`) were silently skipped; they are now tagged.
- Self-closing tags keep their spacing: `<input name="a" />` → `<input name="a" id="input-a" />`.

## 1.3.0 — 2026-07-16

Fixes that make a clean install actually work. Every previously published version of `@idomatic/create` required [Bun](https://bun.sh) to be installed globally, which broke the only documented setup path for anyone without it.

**Packages:** `@idomatic/core@1.3.0`, `@idomatic/create@1.2.1`, `@idomatic/parser-js@1.1.1`, `@idomatic/parser-html@1.1.1`

### Fixed

- **`npm init @idomatic` failed with `env: bun: No such file or directory`.** The `@idomatic/create` bin declared a `bun` shebang; it now runs on Node like every other package. Setup works on a stock Node install.
- **`idomatic scan` crashed with `Cannot read properties of undefined` when no `.idomatic.config.json` was present.** `getUserConfig()` logged "Using default config" but returned nothing. It now returns the default config, and merges it with a user config so a partial `.idomatic.config.json` no longer crashes the scan.
- The default config was never shipped — `const/` was missing from the published `files` whitelist.
- Setup pointed users at `npx idomatic --init-scan`, which is not a real command and exited with "Unsupported command". It now prints `npx idomatic scan --dry`.
- A missing parser dumped a raw stack trace. It now names the package to install.

### Changed

- **`idomatic scan` with no flag no longer writes.** It previously rewrote every matching file in the project, while the README documented it as printing usage. Applying changes now requires an explicit `--write`. Scripts relying on bare `scan` to write must be updated.

### Added

- `repository`, `homepage` and `bugs` metadata on all four packages, and a real `description` for `@idomatic/core` and `@idomatic/create`.

## 1.2.0 — 2026-07-12

Semantic ids, a configurable id strategy, and a full docs/site refresh.

**Packages:** `@idomatic/core@1.2.0`, `@idomatic/create@1.2.0`, `@idomatic/parser-js@1.1.0`, `@idomatic/parser-html@1.1.0`

### Added

- **Semantic id generation** — ids are derived from an element's context (`aria-label`, `name`, `placeholder`, `alt`, text content, or tag), e.g. `button-submit-login` instead of a random hash.
- **`idStrategy` config option** — `"semantic"` (default) for readable ids, or `"random"` for `${prefix}${uuid}`.
- Automated test coverage (Vitest) across both parsers.

### Changed

- Ids are now **idempotent** — re-running never renames or duplicates an existing id (the generator is seeded with ids already present in the file), so diffs stay clean and it's safe to run in CI.
- Default `prefix` is now empty (`""`) for cleaner ids out of the box.

### Fixed

- Declared `@babel/parser` as a dependency of `@idomatic/parser-js`. A fresh install could previously resolve an incompatible major version and crash on the first scan.
- Fixed a broken internal import in the core default config.

## Earlier releases

For versions before 1.2.0, see the [GitHub releases](https://github.com/AmarSmajlovic/idomatic/releases) and the commit history.
