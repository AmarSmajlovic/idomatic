"use client";

import { useState } from "react";

type Target = {
  key: string;
  tag: string;
  label: string;
  source: string;
  id: string;
};

// Each id is what idomatic actually writes for this markup.
const targets: Record<string, Target> = {
  heading: { key: "heading", tag: "h2", label: "Sign in", source: "text content", id: "h2-sign-in" },
  email: { key: "email", tag: "input", label: "email", source: "name", id: "input-email" },
  password: { key: "password", tag: "input", label: "password", source: "name", id: "input-password" },
  submit: { key: "submit", tag: "button", label: "Submit login", source: "aria-label", id: "button-submit-login" },
  forgot: { key: "forgot", tag: "a", label: "Forgot password?", source: "text content", id: "a-forgot-password" },
};

const order = ["heading", "email", "password", "submit", "forgot"];

export default function Inspector() {
  const [inspected, setInspected] = useState("submit");
  const [applied, setApplied] = useState(false);
  const [attr, setAttr] = useState<"id" | "data-testid">("id");

  const t = targets[inspected];
  const selector =
    attr === "id"
      ? `page.locator("#${t.id}")`
      : `page.getByTestId("${t.id}")`;

  // Hover and keyboard focus both inspect, like an accessibility inspector.
  const inspect = (key: string) => ({
    onMouseEnter: () => setInspected(key),
    onFocus: () => setInspected(key),
    "data-inspected": inspected === key ? "" : undefined,
    "data-applied": applied ? "" : undefined,
    style: { "--i": order.indexOf(key) } as React.CSSProperties,
  });

  const tag = (key: string, below = false) =>
    applied ? (
      <span className={below ? "lp-tag lp-tag-below" : "lp-tag"} aria-hidden="true">
        {attr}=&quot;{targets[key].id}&quot;
      </span>
    ) : null;

  return (
    <div className="lp-inspector">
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
        <div className="lp-demo-row">
          <div className="lp-target" {...inspect("submit")}>
            {tag("submit")}
            <button type="button" className="lp-demo-btn" aria-label="Submit login">
              Log in
            </button>
          </div>
          <div className="lp-target" {...inspect("forgot")}>
            {tag("forgot", true)}
            <a
              className="lp-demo-link"
              href="#inspector"
              onClick={(e) => e.preventDefault()}
            >
              Forgot password?
            </a>
          </div>
        </div>
      </div>

      <aside className="lp-panel" aria-label="Inspector">
        <p className="lp-panel-title">Inspector</p>
        <dl className="lp-props" aria-live="polite">
          <dt>Element</dt>
          <dd>
            <code>&lt;{t.tag}&gt;</code>
          </dd>
          <dt>Label</dt>
          <dd>
            {t.label} <span className="lp-muted">from {t.source}</span>
          </dd>
          <dt>Identifier</dt>
          <dd>
            {applied ? (
              <code className="lp-id">{t.id}</code>
            ) : (
              <span className="lp-muted">None</span>
            )}
          </dd>
          <dt className="lp-wide">Test selector</dt>
          <dd className="lp-wide">
            {applied ? (
              <code className="lp-selector">{selector}</code>
            ) : (
              <span className="lp-muted">
                Nothing stable. You&apos;d fall back to a class or the DOM position.
              </span>
            )}
          </dd>
        </dl>

        <div className="lp-panel-actions">
          <button
            type="button"
            className="lp-btn lp-btn-primary"
            onClick={() => setApplied((a) => !a)}
            aria-pressed={applied}
          >
            {applied ? "Undo" : "Run idomatic"}
          </button>
          <label className="lp-attr">
            <span>Attribute</span>
            <select
              value={attr}
              onChange={(e) => setAttr(e.target.value as "id" | "data-testid")}
            >
              <option value="id">id</option>
              <option value="data-testid">data-testid</option>
            </select>
          </label>
        </div>
      </aside>
    </div>
  );
}
