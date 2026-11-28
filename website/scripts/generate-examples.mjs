// Regenerates src/components/landing/examples.ts by running the real parsers
// on each "before" sample. Run from website/: node scripts/generate-examples.mjs
import fs from "fs";
import os from "os";
import path from "path";
import { fileURLToPath } from "url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const parseHTML = (await import(path.join(root, "packages/parser-html/index.js"))).default;
const parseJS = (await import(path.join(root, "packages/parser-js/index.js"))).default;
const parseSwift = (await import(path.join(root, "packages/parser-swift/index.js"))).default;
const parseDart = (await import(path.join(root, "packages/parser-dart/index.js"))).default;
const parseKotlin = (await import(path.join(root, "packages/parser-kotlin/index.js"))).default;

const SOLID = ["For", "Index", "Show", "Switch", "Match", "Suspense", "ErrorBoundary", "Portal", "Dynamic"];

const entries = [
  // ---------- Component frameworks ----------
  {
    key: "react", tool: "Playwright", test: "await page.locator(\"#button-submit-login\").click();", group: "Component frameworks", label: "React",
    also: "Preact, Next.js, Remix", files: [".jsx", ".tsx", ".js", ".ts"], preset: "React (JS/TSX)",
    note: "JSX goes through a real AST parser. Text content counts as a label. Fragments are skipped.",
    file: "LoginForm.tsx", parser: "js",
    before: `export function LoginForm() {
  return (
    <form onSubmit={signIn}>
      <h1>Sign in</h1>
      <input name="email" placeholder="Email" />
      <button aria-label="Submit login">Log in</button>
    </form>
  );
}`,
  },
  {
    key: "react-native", tool: "Detox", test: "await element(by.id(\"pressable-log-in\")).tap();", group: "Component frameworks", label: "React Native",
    files: [".jsx", ".tsx"], preset: "React Native", attr: "testID",
    note: "Writes testID instead of id. accessibilityLabel counts as a label.",
    file: "Login.tsx", parser: "js",
    before: `export function Login() {
  return (
    <View>
      <TextInput placeholder="Email" />
      <Pressable accessibilityLabel="Log in" onPress={submit}>
        <Text>Log in</Text>
      </Pressable>
    </View>
  );
}`,
  },
  {
    key: "solid", tool: "Playwright", test: "await expect(page.locator(\"#p-nothing-to-do\")).toBeVisible();", group: "Component frameworks", label: "SolidJS",
    files: [".jsx", ".tsx"], preset: "SolidJS", exclude: SOLID,
    note: "Same parser as React. <For>, <Show> and the other control-flow components render no element, so they are skipped.",
    file: "Todos.tsx", parser: "js",
    before: `export function Todos() {
  return (
    <ul>
      <For each={todos()}>{(todo) => <li>{todo.title}</li>}</For>
      <Show when={!todos().length}>
        <p>Nothing to do</p>
      </Show>
    </ul>
  );
}`,
  },
  {
    key: "vue", tool: "Playwright", test: "await page.locator(\"#button-run-search\").click();", group: "Component frameworks", label: "Vue",
    files: [".vue"], preset: "HTML / Vue",
    note: "Only the <template> block is touched. A bound :id counts as an existing id.",
    file: "SearchBar.vue",
    before: `<template>
  <form @submit.prevent="search">
    <input name="query" v-model="q" placeholder="Search" />
    <button aria-label="Run search">Go</button>
  </form>
</template>`,
  },
  {
    key: "svelte", tool: "Playwright", test: "await page.locator(\"#button-increment\").click();", group: "Component frameworks", label: "Svelte",
    files: [".svelte"], preset: "Svelte",
    note: "Markup only. <script>, <style>, <svelte:head> and <slot> are left alone.",
    file: "Counter.svelte",
    before: `<script>
  let count = $state(0);
</script>

<button aria-label="Increment" onclick={() => count++}>
  {count}
</button>`,
  },
  {
    key: "astro", tool: "Playwright", test: "await page.locator(\"#nav-main a\").first().click();", group: "Component frameworks", label: "Astro",
    files: [".astro"], preset: "Astro",
    note: "The --- frontmatter is left alone. <Fragment> and <slot> are skipped.",
    file: "Nav.astro",
    before: `---
const links = ["docs", "blog"];
---
<nav aria-label="Main">
  {links.map((l) => <a href={\`/\${l}\`}>{l}</a>)}
</nav>`,
  },
  {
    key: "angular", tool: "Playwright", test: "await page.locator(\"#input-query\").fill(\"shoes\");", group: "Component frameworks", label: "Angular",
    files: [".html", ".component.ts"], preset: "Angular",
    note: "External templateUrl files and inline template: strings in @Component. Control flow (@if, @for) is left alone.",
    file: "search.component.ts", parser: "js",
    before: `@Component({
  selector: "app-search",
  template: \`
    <form (ngSubmit)="search()">
      <input name="query" [(ngModel)]="q" />
      @if (results.length > 0) {
        <p>{{ results.length }} results</p>
      }
    </form>
  \`,
})
export class SearchComponent {}`,
  },
  {
    key: "lit", tool: "Playwright", test: "await page.locator(\"#button-add-todo\").click();", group: "Component frameworks", label: "Lit",
    also: "Web Components", files: [".js", ".ts"], preset: "Lit / Web Components",
    note: "html`` and svg`` templates, nested ones included. ${...} expressions are never touched.",
    file: "todo-list.ts", parser: "js",
    before: `class TodoList extends LitElement {
  render() {
    return html\`
      <ul>
        \${this.items.map((i) => html\`<li>\${i}</li>\`)}
      </ul>
      <button aria-label="Add todo" @click=\${this.add}>+</button>
    \`;
  }
}`,
  },
  {
    key: "ember", tool: "Ember test helpers", test: "await click('[data-test=\"button-add-todo\"]');", group: "Component frameworks", label: "Ember",
    files: [".hbs", ".gjs", ".gts"], preset: "Handlebars / Ember", attr: "data-test",
    note: "Classic .hbs and <template> tags in .gjs/.gts. Works well with ember-test-selectors' data-test attributes.",
    file: "todo-list.gjs",
    before: `export default class TodoList extends Component {
  <template>
    <ul>
      {{#each @todos as |todo|}}
        <li>{{todo.title}}</li>
      {{/each}}
    </ul>
    <button aria-label="Add todo" {{on "click" this.add}}>+</button>
  </template>
}`,
  },
  // ---------- Native apps ----------
  {
    key: "swiftui", tool: "XCUITest", test: "app.buttons[\"button-log-in\"].tap()", group: "Native apps", label: "SwiftUI",
    files: [".swift"], preset: "SwiftUI (iOS / macOS)", attr: "accessibilityIdentifier",
    note: "Controls get .accessibilityIdentifier at the end of their modifier chain. Containers like VStack are skipped: SwiftUI would pass their identifier to every child.",
    file: "LoginView.swift", parser: "swift",
    before: `struct LoginView: View {
    @State private var email = ""
    @State private var remember = false

    var body: some View {
        VStack(spacing: 16) {
            TextField("Email", text: $email)
                .textContentType(.emailAddress)
            Button("Log in") { signIn() }
                .buttonStyle(.borderedProminent)
            Toggle(isOn: $remember) {
                Text("Remember me")
            }
        }
    }
}`,
  },
  {
    key: "flutter", tool: "flutter_test", test: "await tester.tap(find.byKey(const Key('elevatedbutton-log-in')));", group: "Native apps", label: "Flutter",
    files: [".dart"], preset: "Flutter", attr: "key",
    note: "Widgets in build methods get a Key. Widgets that one line repeats (for, .map, itemBuilder) are skipped, so Flutter never sees duplicate keys.",
    file: "login_page.dart", parser: "dart",
    before: `@override
Widget build(BuildContext context) {
  return Column(
    children: [
      TextField(
        controller: _email,
        decoration: const InputDecoration(labelText: 'Email'),
      ),
      ElevatedButton(
        onPressed: _login,
        child: const Text('Log in'),
      ),
      for (final tip in tips) Text(tip),
    ],
  );
}`,
  },
  {
    key: "compose", tool: "Compose UI test", test: "composeTestRule.onNodeWithTag(\"button-log-in\").performClick()", group: "Native apps", label: "Jetpack Compose",
    also: "Compose Multiplatform", files: [".kt"], preset: "Jetpack Compose (Android / Multiplatform)", attr: "testTag",
    note: "Controls get Modifier.testTag. An existing modifier is extended, and the imports are added if missing. Previews are skipped.",
    file: "LoginScreen.kt", parser: "kotlin",
    before: `@Composable
fun LoginScreen(onLogin: () -> Unit) {
    var email by remember { mutableStateOf("") }
    Column {
        TextField(
            value = email,
            onValueChange = { email = it },
            label = { Text("Email") },
        )
        Button(onClick = onLogin, modifier = Modifier.fillMaxWidth()) {
            Text("Log in")
        }
    }
}`,
  },
  // ---------- Server templates ----------
  {
    key: "blade", tool: "Laravel Dusk", test: "$browser->type(\"#input-email\", \"a@b.co\");", group: "Server templates", label: "Laravel Blade",
    files: [".blade.php"], preset: "Laravel Blade",
    note: "@php blocks, {{-- comments --}} and raw PHP are left alone. <x-slot> is skipped.",
    file: "login.blade.php",
    before: `<form method="POST" action="{{ route('login') }}">
  @csrf
  <input name="email" value="{{ old('email') }}">
  <x-button aria-label="Log in">Log in</x-button>
</form>`,
  },
  {
    key: "twig", tool: "Playwright", test: "await page.locator(\"#button-load-more\").click();", group: "Server templates", label: "Twig",
    also: "Symfony, Craft CMS", files: [".twig", ".html.twig"], preset: "Twig (Symfony)",
    note: "{# comments #} are skipped; {% %} and {{ }} inside a tag are fine.",
    file: "list.html.twig",
    before: `{% for p in products %}
  <li title="{{ p.name }}">
    <a href="{{ path('product', {id: p.id}) }}">{{ p.name }}</a>
  </li>
{% endfor %}
<button aria-label="Load more">More</button>`,
  },
  {
    key: "jinja", tool: "Playwright", test: "await page.locator(\"#input-username\").fill(\"amar\");", group: "Server templates", label: "Django / Jinja",
    also: "Nunjucks, Flask", files: [".html", ".jinja", ".j2", ".njk"], preset: "Django / Jinja / Nunjucks",
    note: "{# comments #} are skipped, also in .html files that use {% %} tags.",
    file: "login.html",
    before: `<form method="post">
  {% csrf_token %}
  <input name="username" placeholder="{{ _('Username') }}">
  <button type="submit">{% trans "Sign in" %}</button>
</form>`,
  },
  {
    key: "erb", tool: "Capybara", test: "find(\"#button-check-out\").click", group: "Server templates", label: "Rails ERB",
    also: "EJS", files: [".erb", ".ejs"], preset: "Ruby on Rails (ERB) or EJS",
    note: "Everything between <% and %> is left alone. Markup from helpers like link_to is generated at runtime, so add those ids by hand.",
    file: "cart.html.erb",
    before: `<section class="cart">
  <% @items.each do |item| %>
    <article title="<%= item.name %>">
      <h2><%= item.name %></h2>
    </article>
  <% end %>
  <button aria-label="Check out">Pay</button>
</section>`,
  },
  {
    key: "razor", tool: "Playwright for .NET", test: "await Page.Locator(\"#p-status\").IsVisibleAsync();", group: "Server templates", label: "ASP.NET Razor",
    also: "Blazor", files: [".cshtml", ".razor"], preset: "ASP.NET Razor / Blazor",
    note: "C# blocks, @model List<T> and other generics are left alone. In Blazor, components that would reject an unknown parameter are skipped.",
    file: "Counter.razor",
    before: `@page "/counter"
<h1>Counter</h1>
<p role="status">Current count: @currentCount</p>
<button class="btn" @onclick="Increment">Click me</button>
<ProductCard Product="@featured" />

@code {
    private int currentCount = 0;
}`,
  },
  {
    key: "handlebars", tool: "Playwright", test: "await page.locator(\"#a-read-more\").click();", group: "Server templates", label: "Handlebars",
    also: "Mustache", files: [".hbs", ".handlebars"], preset: "Handlebars / Ember",
    note: "Mustaches inside a tag are fine. A value like alt=\"{{title}}\" is never used to build a name.",
    file: "card.hbs",
    before: `<article {{#if featured}}class="featured"{{/if}}>
  <img alt="{{title}}" src="{{cover}}">
  <a title="Read more" href="{{url}}">Read</a>
</article>`,
  },
  {
    key: "pug", tool: "Playwright", test: "await page.locator(\"#button-log-in\").click();", group: "Server templates", label: "Pug",
    files: [".pug"], preset: "Pug",
    note: "Ids are added as Pug attributes. #id shorthand counts as an existing id; comments, code and text blocks are left alone.",
    file: "login.pug",
    before: `form.login(method="post")
  input(name="email" placeholder="Email")
  button.btn(aria-label="Log in") Log in
  //- a(href="/old") not this one`,
  },
  {
    key: "php", tool: "Playwright", test: "await page.locator(\"#nav-main a\").first().click();", group: "Server templates", label: "PHP",
    files: [".php", ".phtml"], preset: "HTML / Vue (add php to includeExtensions)",
    note: "Plain PHP templates. <?php ?> and <?= ?> blocks are left alone.",
    file: "nav.php",
    before: `<nav aria-label="Main">
  <?php foreach ($links as $l): ?>
    <a href="<?= $l->url ?>"><?= $l->name ?></a>
  <?php endforeach; ?>
</nav>`,
  },
  // ---------- Content ----------
  {
    key: "mdx", tool: "Playwright", test: "await expect(page.locator(\"#callout-heads-up\")).toBeVisible();", group: "Content", label: "MDX",
    files: [".mdx"], preset: "MDX",
    note: "JSX in the document is tagged; code blocks, inline code, imports and links are not.",
    file: "guide.mdx",
    before: `import { Callout } from "../components/Callout";

Use \`<button>\` for actions.

<Callout type="warning" title="Heads up">
  Back up your data first.
</Callout>`,
  },
  {
    key: "html", tool: "Playwright", test: "await page.locator(\"#input-email\").fill(\"a@b.co\");", group: "Content", label: "HTML",
    files: [".html", ".htm"], preset: "HTML / Vue",
    note: "Plain markup. Comments and the contents of <script> and <style> are skipped.",
    file: "index.html",
    before: `<form class="newsletter">
  <input type="email" name="email" placeholder="you@example.com">
  <button type="submit">Subscribe</button>
</form>`,
  },
];

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "idomatic-examples-"));
const out = [];
for (const e of entries) {
  const file = path.join(tmp, e.file);
  fs.writeFileSync(file, e.before);
  const config = { attributeName: e.attr || "id", prefix: "", excludeTags: e.exclude || [] };
  if (e.parser === "js") parseJS(file, config, false);
  else if (e.parser === "swift") await parseSwift(file, config, false);
  else if (e.parser === "dart") await parseDart(file, config, false);
  else if (e.parser === "kotlin") await parseKotlin(file, config, false);
  else await parseHTML(file, config, false);
  const after = fs.readFileSync(file, "utf-8");
  if (after === e.before) throw new Error(`No change for ${e.key}`);
  // The test line must use an id the parser really wrote.
  const candidates = [...e.test.matchAll(/#([\w-]+)|"([\w-]+)"|'([\w-]+)'/g)].map((m) => m[1] || m[2] || m[3]);
  const written = (id) => [`="${id}"`, `("${id}")`, `('${id}')`].some((s) => after.includes(s));
  if (!candidates.some(written)) {
    throw new Error(`${e.key}: none of ${candidates.join(", ")} is an id in the output`);
  }
  const { parser, exclude, ...rest } = e;
  out.push({ ...rest, attr: e.attr || "id", after });
}
fs.rmSync(tmp, { recursive: true, force: true });

const target = path.join(here, "../src/components/landing/examples.ts");
fs.writeFileSync(
  target,
  `// Generated by website/scripts/generate-examples.mjs, which runs the real
// parsers on each "before" sample. Do not edit by hand; rerun the script.

export type Example = {
  key: string;
  tool: string;
  test: string;
  group: "Component frameworks" | "Native apps" | "Server templates" | "Content";
  label: string;
  also?: string;
  files: string[];
  preset: string;
  note: string;
  file: string;
  attr: string;
  before: string;
  after: string;
};

export const examples: Example[] = ${JSON.stringify(out, null, 2)};
`
);
console.log(`Wrote ${out.length} examples to ${path.relative(process.cwd(), target)}`);
