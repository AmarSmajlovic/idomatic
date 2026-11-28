"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { examples } from "./examples";

// Wrap every generated ` id="..."` so the only colour in the code is what idomatic wrote.
function markIds(code: string): ReactNode[] {
  const parts = code.split(/( id="[^"]*")/g);
  return parts.map((part, i) =>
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
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const ex = examples[active];

  const onKeyDown = (e: KeyboardEvent) => {
    const last = examples.length - 1;
    const next =
      e.key === "ArrowRight" ? (active === last ? 0 : active + 1)
      : e.key === "ArrowLeft" ? (active === 0 ? last : active - 1)
      : e.key === "Home" ? 0
      : e.key === "End" ? last
      : null;
    if (next === null) return;
    e.preventDefault();
    setActive(next);
    tabs.current[next]?.focus();
  };

  return (
    <div className="lp-fw">
      <div className="lp-tabs" role="tablist" aria-label="Framework" onKeyDown={onKeyDown}>
        {examples.map((x, i) => (
          <button
            key={x.key}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`fw-tab-${x.key}`}
            aria-selected={i === active}
            aria-controls="fw-panel"
            tabIndex={i === active ? 0 : -1}
            className="lp-tab"
            onClick={() => setActive(i)}
          >
            {x.label}
          </button>
        ))}
      </div>

      <div
        id="fw-panel"
        role="tabpanel"
        aria-labelledby={`fw-tab-${ex.key}`}
        className="lp-fw-panel"
      >
        <p className="lp-fw-note">{ex.note}</p>
        <div className="lp-diff">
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
              <code>{markIds(ex.after)}</code>
            </pre>
          </figure>
        </div>
      </div>
    </div>
  );
}
