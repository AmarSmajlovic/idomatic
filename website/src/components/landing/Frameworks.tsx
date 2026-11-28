"use client";

import { useState, type ReactNode } from "react";
import { examples, type Example } from "./examples";

const groups: Example["group"][] = [
  "Component frameworks",
  "Server templates",
  "Content",
];

// Highlight every generated attribute so the only colour in the code is what
// idomatic wrote.
function markIds(code: string, attr: string): ReactNode[] {
  const re = new RegExp(`( ${attr}=["'][^"']*["']|\\(${attr}="[^"]*"\\))`, "g");
  return code.split(re).map((part, i) =>
    i % 2 === 1 ? (
      <mark key={i} className="lp-added">
        {part}
      </mark>
    ) : (
      part
    )
  );
}

export default function Frameworks() {
  const [key, setKey] = useState(examples[0].key);
  const ex = examples.find((e) => e.key === key) ?? examples[0];

  return (
    <div className="lp-fw">
      <label className="lp-fw-select">
        <span>Framework or template language</span>
        <select value={key} onChange={(e) => setKey(e.target.value)}>
          {groups.map((g) => (
            <optgroup key={g} label={g}>
              {examples
                .filter((e) => e.group === g)
                .map((e) => (
                  <option key={e.key} value={e.key}>
                    {e.label}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </label>

      <nav className="lp-fw-list" aria-label="Frameworks and template languages">
        {groups.map((g) => (
          <div key={g} className="lp-fw-group">
            <h3>{g}</h3>
            <ul>
              {examples
                .filter((e) => e.group === g)
                .map((e) => (
                  <li key={e.key}>
                    <button
                      type="button"
                      aria-current={e.key === key ? "true" : undefined}
                      aria-controls="fw-panel"
                      onClick={() => setKey(e.key)}
                    >
                      {e.label}
                    </button>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </nav>

      <div id="fw-panel" className="lp-fw-panel" aria-live="polite">
        <h3 className="lp-fw-title">
          {ex.label}
          {ex.also && <span className="lp-muted"> and {ex.also}</span>}
        </h3>
        <dl className="lp-fw-meta">
          <dt>Files</dt>
          <dd>
            {ex.files.map((f) => (
              <code key={f}>{f}</code>
            ))}
          </dd>
          <dt>Setup choice</dt>
          <dd>{ex.preset}</dd>
          {ex.attr !== "id" && (
            <>
              <dt>Attribute</dt>
              <dd>
                <code>{ex.attr}</code>
              </dd>
            </>
          )}
        </dl>
        <p className="lp-fw-note">{ex.note}</p>

        <figure className="lp-code">
          <figcaption>
            <span>{ex.file}</span>
            <span className="lp-muted">as written</span>
          </figcaption>
          <pre tabIndex={0}>
            <code>{ex.before}</code>
          </pre>
        </figure>
        <figure className="lp-code">
          <figcaption>
            <span>{ex.file}</span>
            <span className="lp-muted">after idomatic scan --write</span>
          </figcaption>
          <pre tabIndex={0}>
            <code>{markIds(ex.after, ex.attr)}</code>
          </pre>
        </figure>
      </div>
    </div>
  );
}
