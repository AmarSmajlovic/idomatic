import Link from "next/link";
import { Atkinson_Hyperlegible, Red_Hat_Mono } from "next/font/google";
import Inspector from "@/components/landing/Inspector";
import Frameworks from "@/components/landing/Frameworks";
import CopyCommand from "@/components/landing/CopyCommand";
import { Logo } from "@/components/landing/logos";
import { examples } from "@/components/landing/examples";
import "@/components/landing/landing.css";

// Atkinson Hyperlegible was drawn for low-vision readers; this is a page about
// labels and accessible names, so legibility is the point.
const sans = Atkinson_Hyperlegible({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--lp-sans",
});
const mono = Red_Hat_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--lp-mono",
});

const nameSources = [
  { source: "aria-label", markup: '<button aria-label="Submit login">', id: "button-submit-login" },
  { source: "name", markup: '<input name="email">', id: "input-email" },
  { source: "placeholder", markup: '<input placeholder="Search">', id: "input-search" },
  { source: "alt", markup: '<img alt="Team photo">', id: "img-team-photo" },
  { source: "title", markup: '<a title="Read more">', id: "a-read-more" },
  { source: "Text content (JSX)", markup: "<h1>Sign in</h1>", id: "h1-sign-in" },
  { source: "Tag name", markup: "<section>", id: "section" },
];

const faqs = [
  {
    q: "Will it change ids I already have?",
    a: "No. Before writing, idomatic collects every id already in the file. Those are never renamed, and new ids never collide with them. Running it twice gives the same file.",
  },
  {
    q: "Can I use data-testid instead of id?",
    a: 'Yes. Set "attributeName": "data-testid" in .idomatic.config.json, or data-cy, or anything else. In Playwright you then select with page.getByTestId("button-submit-login").',
  },
  {
    q: "What about elements rendered in a loop?",
    a: "An element inside .map(), {#each} or {{#each}} is written once in the source, so every rendered copy shares one id. Scope it in your test, for example page.locator(\"#nav-main #a\").nth(1).",
  },
  {
    q: "Does it add ids to my own components?",
    a: "Yes. In JSX, <Button> gets an id like any other element, so your component needs to pass it through to the element it renders. Add a component to excludeTags if it shouldn't get one.",
  },
  {
    q: "Does it work for mobile apps?",
    a: "Yes. React Native gets testID for Detox and Maestro. SwiftUI gets .accessibilityIdentifier for XCUITest, Flutter gets a Key for find.byKey, and Jetpack Compose gets Modifier.testTag for onNodeWithTag.",
  },
  {
    q: "What can't it see?",
    a: "Markup that only exists at runtime, such as HTML built by a helper function or a component library. idomatic only sees what is written in your files.",
  },
];

const habit = [
  {
    step: "Preview",
    text: "Lists the files that would change. Touches nothing.",
    lines: [
      ["cmd", "$ npx idomatic scan --dry"],
      ["", "[Dry Run] Would update: src/Login.tsx"],
      ["", "[Dry Run] Would update: ios/Login.swift"],
    ],
  },
  {
    step: "Write",
    text: "Adds the missing ids. A second run finds nothing to do.",
    lines: [
      ["cmd", "$ npx idomatic scan --write"],
      ["", "✅ Updated: src/Login.tsx"],
      ["", "✅ Updated: ios/Login.swift"],
    ],
  },
  {
    step: "Keep it",
    text: "Fail CI when a new element ships without one.",
    lines: [
      ["", "# .github/workflows/ids.yml"],
      ["cmd", "- run: npx idomatic scan --write"],
      ["cmd", "- run: git diff --exit-code"],
    ],
  },
];

export default function Home() {
  return (
    <div className={`lp ${sans.variable} ${mono.variable}`}>
      <section className="lp-hero" aria-labelledby="lp-title">
        <div className="lp-wrap lp-hero-grid">
          <div className="lp-hero-copy">
            <h1 id="lp-title" className="lp-title">
              Every element gets a name your tests can find.
            </h1>
            <p className="lp-lede">
              idomatic reads the labels already in your code, like aria-label,
              placeholder and button text, and writes them into stable ids. On
              the web that&apos;s <code>id</code>; in SwiftUI, Flutter and
              Compose it&apos;s what their test tools look for. Ids you already
              have are never renamed.
            </p>
            <div className="lp-hero-actions">
              <CopyCommand command="npm init @idomatic" />
              <Link href="/docs" className="lp-link">
                Read the docs
              </Link>
            </div>
            <a href="#lp-frameworks" className="lp-works">
              <span className="lp-works-logos" aria-hidden="true">
                {examples
                  .filter((e) => e.key !== "react-native")
                  .map((e) => (
                    <Logo key={e.key} name={e.key} size={20} />
                  ))}
              </span>
              <span className="lp-works-text">
                {examples.length} frameworks, web and native
              </span>
            </a>
          </div>
          <div className="lp-hero-demo" id="inspector">
            <Inspector />
          </div>
        </div>
      </section>

      <section className="lp-section" aria-labelledby="lp-sources">
        <div className="lp-wrap lp-split">
          <div className="lp-sticky">
            <h2 id="lp-sources" className="lp-h2">
              Where the name comes from
            </h2>
            <p>
              idomatic checks these in order and uses the first one it finds.
              Two elements that end up with the same name get{" "}
              <code>-2</code>, <code>-3</code> and so on.
            </p>
            <p>
              Native code works the same way: <code>.accessibilityLabel</code>,
              a title, <code>labelText</code> or{" "}
              <code>contentDescription</code>, then the text.
            </p>
            <p>
              These labels are also an element&apos;s accessible name. If
              something comes out as plain <code>div</code>, a screen reader
              probably can&apos;t describe it either. Check it in your
              browser&apos;s accessibility panel or the{" "}
              <a
                className="lp-link"
                href="https://developer.apple.com/documentation/accessibility/accessibility-inspector"
              >
                Accessibility Inspector
              </a>
              .
            </p>
          </div>
          <ol className="lp-sources">
            {nameSources.map((s) => (
              <li key={s.source}>
                <span className="lp-source">{s.source}</span>
                <code className="lp-source-markup">{s.markup}</code>
                <code className="lp-id">{s.id}</code>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="lp-section lp-section-tinted" aria-labelledby="lp-frameworks">
        <div className="lp-wrap">
          <h2 id="lp-frameworks" className="lp-h2">
            Works with the code you already have
          </h2>
          <p className="lp-section-lede">
            Pick yours to see what it scans, what it writes and what your test
            looks like. Every example is real output from the parsers.
          </p>
          <Frameworks />
        </div>
      </section>

      <section className="lp-section" aria-labelledby="lp-habit">
        <div className="lp-wrap">
          <h2 id="lp-habit" className="lp-h2">
            Make it a habit, not a cleanup
          </h2>
          <p className="lp-section-lede">
            Run it once to catch up, then let CI keep it that way. New elements
            get their ids in the same pull request that adds them.
          </p>
          <ol className="lp-habit">
            {habit.map((h) => (
              <li key={h.step}>
                <h3>{h.step}</h3>
                <p>{h.text}</p>
                <pre className="lp-terminal" tabIndex={0}>
                  <code>
                    {h.lines.map(([kind, line], i) => (
                      <span key={i} className={kind === "cmd" ? "lp-cmd" : undefined}>
                        {line}
                        {"\n"}
                      </span>
                    ))}
                  </code>
                </pre>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="lp-section" aria-labelledby="lp-faq">
        <div className="lp-wrap">
          <h2 id="lp-faq" className="lp-h2">
            Questions
          </h2>
          <div className="lp-faq">
            {faqs.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-section lp-closing" aria-labelledby="lp-start">
        <div className="lp-wrap lp-closing-inner">
          <div>
            <h2 id="lp-start" className="lp-h2">
              Try it on one folder first
            </h2>
            <p>
              Setup asks which framework you use, writes{" "}
              <code>.idomatic.config.json</code> and installs the right parser.
              Point <code>excludeFiles</code> at everything but one folder, run
              with <code>--dry</code>, and read the list.
            </p>
          </div>
          <CopyCommand command="npm init @idomatic" />
        </div>
      </section>
    </div>
  );
}
