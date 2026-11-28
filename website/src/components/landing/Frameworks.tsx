"use client";

import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { examples, type Example } from "./examples";
import { Logo, brand } from "./logos";

const groups: Example["group"][] = [
  "Component frameworks",
  "Native apps",
  "Server templates",
  "Content",
];

// Highlight every generated attribute so the only red in the code is what
// idomatic wrote.
function markIds(code: string, attr: string): ReactNode[] {
  const re = new RegExp(
    `( ${attr}=["'][^"']*["']|\\(${attr}="[^"]*"\\)|\\.${attr}\\("[^"]*"\\))`,
    "g"
  );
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
  const panel = useRef<HTMLDivElement>(null);
  const ex = examples.find((e) => e.key === key) ?? examples[0];
  const { color, dark } = brand(ex.key);

  const select = (next: string) => {
    setKey(next);
    // On small screens the card is below the grid; bring it into view.
    const el = panel.current;
    if (el && el.getBoundingClientRect().top > window.innerHeight * 0.6) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    }
  };

  return (
    <div className="lp-fw">
      {groups.map((g) => (
        <div key={g} className="lp-fw-group">
          <h3>{g}</h3>
          <ul className="lp-tiles">
            {examples
              .filter((e) => e.group === g)
              .map((e) => (
                <li key={e.key}>
                  <button
                    type="button"
                    className="lp-tile"
                    aria-pressed={e.key === key}
                    aria-controls="fw-panel"
                    onClick={() => select(e.key)}
                    style={{ "--brand": brand(e.key).color } as CSSProperties}
                    data-dark={brand(e.key).dark ? "" : undefined}
                  >
                    <Logo name={e.key} size={26} />
                    <span className="lp-tile-name">{e.label}</span>
                    <span className="lp-tile-files">{e.files.slice(0, 2).join(" ")}</span>
                  </button>
                </li>
              ))}
          </ul>
        </div>
      ))}

      <div
        id="fw-panel"
        ref={panel}
        className="lp-card"
        aria-live="polite"
        style={{ "--brand": color } as CSSProperties}
        data-dark={dark ? "" : undefined}
      >
        <div className="lp-card-head">
          <Logo name={ex.key} size={36} />
          <div>
            <h3 className="lp-card-title">{ex.label}</h3>
            {ex.also && <p className="lp-card-also">Also {ex.also}</p>}
          </div>
        </div>

        <div className="lp-card-body">
          <dl className="lp-card-facts">
            <dt>Set up</dt>
            <dd>
              Run <code>npm init @idomatic</code> and choose{" "}
              <strong>{ex.preset}</strong>.
            </dd>
            <dt>Scans</dt>
            <dd className="lp-card-files">
              {ex.files.map((f) => (
                <code key={f}>{f}</code>
              ))}
            </dd>
            {ex.attr === "accessibilityIdentifier" ? (
              <>
                <dt>Writes</dt>
                <dd>
                  A <code>.accessibilityIdentifier(&quot;…&quot;)</code> modifier
                </dd>
              </>
            ) : ex.attr !== "id" && (
              <>
                <dt>Writes</dt>
                <dd>
                  <code>{ex.attr}</code> instead of <code>id</code>
                </dd>
              </>
            )}
            <dt>Good to know</dt>
            <dd>{ex.note}</dd>
            <dt>In your tests</dt>
            <dd>
              <span className="lp-card-tool">{ex.tool}</span>
              <code className="lp-card-test">{ex.test}</code>
            </dd>
          </dl>

          <div className="lp-card-code">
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
      </div>
    </div>
  );
}
