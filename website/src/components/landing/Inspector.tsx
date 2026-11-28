"use client";

import { useState, type CSSProperties } from "react";
import { Logo } from "./logos";

type Code = "web" | "swiftui" | "flutter" | "compose";

type Spec = {
  element: string;
  label: string;
  source: string;
  id: string;
};

type Target = {
  key: string;
  /** XCUITest element query for this kind of element. */
  query: string;
  specs: Record<Code, Spec>;
};

// Each id is what the parser for that platform writes for the same screen.
const targets: Record<string, Target> = {
  heading: {
    key: "heading",
    query: "staticTexts",
    specs: {
      web: { element: "<h2>", label: "Sign in", source: "text content", id: "h2-sign-in" },
      swiftui: { element: "Text", label: "Sign in", source: "the title", id: "text-sign-in" },
      flutter: { element: "Text", label: "Sign in", source: "the text", id: "text-sign-in" },
      compose: { element: "Text", label: "Sign in", source: "the text", id: "text-sign-in" },
    },
  },
  email: {
    key: "email",
    query: "textFields",
    specs: {
      web: { element: "<input>", label: "email", source: "name", id: "input-email" },
      swiftui: { element: "TextField", label: "Email", source: "the title", id: "textfield-email" },
      flutter: { element: "TextField", label: "Email", source: "labelText", id: "textfield-email" },
      compose: { element: "TextField", label: "Email", source: "label", id: "textfield-email" },
    },
  },
  password: {
    key: "password",
    query: "secureTextFields",
    specs: {
      web: { element: "<input>", label: "password", source: "name", id: "input-password" },
      swiftui: { element: "SecureField", label: "Password", source: "the title", id: "securefield-password" },
      flutter: { element: "TextField", label: "Password", source: "labelText", id: "textfield-password" },
      compose: { element: "TextField", label: "Password", source: "label", id: "textfield-password" },
    },
  },
  submit: {
    key: "submit",
    query: "buttons",
    specs: {
      web: { element: "<button>", label: "Submit login", source: "aria-label", id: "button-submit-login" },
      swiftui: { element: "Button", label: "Submit login", source: ".accessibilityLabel", id: "button-submit-login" },
      flutter: { element: "ElevatedButton", label: "Log in", source: "its child Text", id: "elevatedbutton-log-in" },
      compose: { element: "Button", label: "Log in", source: "its content", id: "button-log-in" },
    },
  },
  forgot: {
    key: "forgot",
    query: "buttons",
    specs: {
      web: { element: "<a>", label: "Forgot password?", source: "text content", id: "a-forgot-password" },
      swiftui: { element: "Button", label: "Forgot password?", source: "the title", id: "button-forgot-password" },
      flutter: { element: "TextButton", label: "Forgot password?", source: "its child Text", id: "textbutton-forgot-password" },
      compose: { element: "TextButton", label: "Forgot password?", source: "its content", id: "textbutton-forgot-password" },
    },
  },
};

const order = ["heading", "email", "password", "submit", "forgot"];

type Platform = {
  key: string;
  name: string;
  logo?: string;
  code: Code;
  tool: string;
  written: (id: string) => string;
  select: (id: string, t: Target) => string;
};

const platforms: Platform[] = [
  {
    key: "web", name: "id", logo: "html", code: "web", tool: "Playwright",
    written: (id) => `id="${id}"`,
    select: (id) => `page.locator("#${id}")`,
  },
  {
    key: "testid", name: "data-testid", code: "web", tool: "Testing Library",
    written: (id) => `data-testid="${id}"`,
    select: (id) => `screen.getByTestId("${id}")`,
  },
  {
    key: "swiftui", name: "SwiftUI", logo: "swiftui", code: "swiftui", tool: "XCUITest",
    written: (id) => `.accessibilityIdentifier("${id}")`,
    select: (id, t) => `app.${t.query}["${id}"]`,
  },
  {
    key: "flutter", name: "Flutter", logo: "flutter", code: "flutter", tool: "flutter_test",
    written: (id) => `key: Key('${id}')`,
    select: (id) => `find.byKey(const Key('${id}'))`,
  },
  {
    key: "compose", name: "Compose", logo: "compose", code: "compose", tool: "Compose UI test",
    written: (id) => `.testTag("${id}")`,
    select: (id) => `onNodeWithTag("${id}")`,
  },
];

export default function Inspector() {
  const [inspected, setInspected] = useState("submit");
  const [applied, setApplied] = useState(false);
  const [platformKey, setPlatformKey] = useState("web");

  const platform = platforms.find((p) => p.key === platformKey) ?? platforms[0];
  const t = targets[inspected];
  const spec = t.specs[platform.code];

  // Hover and keyboard focus both inspect, like an accessibility inspector.
  const inspect = (key: string) => ({
    onMouseEnter: () => setInspected(key),
    onFocus: () => setInspected(key),
    "data-inspected": inspected === key ? "" : undefined,
    style: { "--i": order.indexOf(key) } as CSSProperties,
  });

  // Keyed by platform so the tags animate in again when it changes.
  const tag = (key: string) =>
    applied ? (
      <span key={platform.key} className="lp-tag" aria-hidden="true">
        {platform.written(targets[key].specs[platform.code].id)}
      </span>
    ) : null;

  return (
    <div className="lp-inspector" data-platform={platform.code}>
      <fieldset className="lp-platforms">
        <legend className="lp-sr">Platform</legend>
        {platforms.map((p) => (
          <label key={p.key} className="lp-platform">
            <input
              type="radio"
              name="lp-platform"
              value={p.key}
              checked={p.key === platformKey}
              onChange={() => setPlatformKey(p.key)}
            />
            {p.logo && <Logo name={p.logo} size={16} />}
            <span>{p.name}</span>
          </label>
        ))}
      </fieldset>

      <div
        className="lp-stage"
        role="group"
        aria-label="Sample sign-in screen. Hover or tab through it to inspect each element."
      >
        <div className="lp-target lp-target-block" {...inspect("heading")} tabIndex={0}>
          {tag("heading")}
          <h2 className="lp-demo-h">Sign in</h2>
        </div>
        <div className="lp-target lp-target-block" {...inspect("email")}>
          {tag("email")}
          <input
            className="lp-demo-input"
            name="email"
            placeholder="Email"
            aria-label="Email (sample field)"
            readOnly
          />
        </div>
        <div className="lp-target lp-target-block" {...inspect("password")}>
          {tag("password")}
          <input
            className="lp-demo-input"
            name="password"
            type="password"
            placeholder="Password"
            aria-label="Password (sample field)"
            readOnly
          />
        </div>
        <div className="lp-target" {...inspect("submit")}>
          {tag("submit")}
          <button type="button" className="lp-demo-btn" aria-label="Submit login">
            Log in
          </button>
        </div>
        <div className="lp-target" {...inspect("forgot")}>
          {tag("forgot")}
          <a className="lp-demo-link" href="#inspector" onClick={(e) => e.preventDefault()}>
            Forgot password?
          </a>
        </div>
      </div>

      <aside className="lp-panel" aria-label="Inspector">
        <dl className="lp-props" aria-live="polite">
          <dt>Element</dt>
          <dd>
            <code>{spec.element}</code>
          </dd>
          <dt>Label</dt>
          <dd>
            {spec.label} <span className="lp-muted">from {spec.source}</span>
          </dd>
          <dt>Identifier</dt>
          <dd>
            {applied ? <code className="lp-id">{spec.id}</code> : <span className="lp-muted">None</span>}
          </dd>
          <dt className="lp-wide">In {platform.tool}</dt>
          <dd className="lp-wide">
            {applied ? (
              <code className="lp-selector">{platform.select(spec.id, t)}</code>
            ) : (
              <span className="lp-muted">
                Nothing stable. You&apos;d fall back to the text or the position.
              </span>
            )}
          </dd>
        </dl>

        <button
          type="button"
          className="lp-btn lp-btn-primary"
          onClick={() => setApplied((a) => !a)}
          aria-pressed={applied}
        >
          {applied ? "Undo" : "Run idomatic"}
        </button>
      </aside>
    </div>
  );
}
