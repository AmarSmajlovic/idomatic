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

// What idomatic adds, per kind of identifier. Highlighting it is the only
// red in the code.
const added: Record<string, string> = {
  accessibilityIdentifier: String.raw`\.accessibilityIdentifier\("[^"]*"\)`,
  key: String.raw`key: (?:const )?Key\('[^']*'\),?`,
  testTag: String.raw`(?:modifier = Modifier)?\.testTag\("[^"]*"\),?|import androidx\.compose\.ui\.(?:Modifier|platform\.testTag)`,
};

function markIds(code: string, attr: string): ReactNode[] {
  const pattern = added[attr] ?? String.raw` ${attr}=["'][^"']*["']|\(${attr}="[^"]*"\)`;
  return code.split(new RegExp(`(${pattern})`, "g")).map((part, i) =>
    i % 2 === 1 ? (
      <mark key={i} className="lp-added">
        {part}
      </mark>
    ) : (
      part
    )
  );
}

function writes(ex: Example): ReactNode {
  switch (ex.attr) {
    case "id":
      return null;
    case "accessibilityIdentifier":
      return <><code>.accessibilityIdentifier(&quot;…&quot;)</code> on each control</>;
    case "key":
      return <><code>key: const Key(&apos;…&apos;)</code> on each widget</>;
    case "testTag":
      return <><code>Modifier.testTag(&quot;…&quot;)</code> on each composable</>;
    default:
      return <><code>{ex.attr}</code> instead of <code>id</code></>;
  }
}

export default function Frameworks() {
  const [key, setKey] = useState(examples[0].key);
  const [view, setView] = useState<"after" | "before">("after");
  const panel = useRef<HTMLDivElement>(null);
  const ex = examples.find((e) => e.key === key) ?? examples[0];
  const { color, dark } = brand(ex.key);
  const writesWhat = writes(ex);

  const select = (next: string) => {
    setKey(next);
    setView("after");
    // On small screens the card is below the picker; bring it into view.
    const el = panel.current;
    if (el && el.getBoundingClientRect().top > window.innerHeight * 0.6) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    }
  };

  return (
    <div className="lp-fw">
      <div className="lp-fw-picker">
        {groups.map((g) => (
          <div key={g} className="lp-fw-group">
            <h3>{g}</h3>
            <ul className="lp-chips">
              {examples
                .filter((e) => e.group === g)
                .map((e) => (
                  <li key={e.key}>
                    <button
                      type="button"
                      className="lp-chip"
                      aria-pressed={e.key === key}
                      aria-controls="fw-panel"
                      onClick={() => select(e.key)}
                      style={{ "--brand": brand(e.key).color } as CSSProperties}
                      data-dark={brand(e.key).dark ? "" : undefined}
                    >
                      <Logo name={e.key} size={18} />
                      {e.label}
                    </button>
                  </li>
                ))}
            </ul>
          </div>
        ))}
        <p className="lp-fw-unsupported">
          Markup that helpers build at runtime, like Rails&apos;{" "}
          <code>link_to</code>, isn&apos;t in the file, so add those ids by hand.
        </p>
      </div>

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

        <dl className="lp-card-facts">
          <div>
            <dt>Set up</dt>
            <dd>
              Run <code>npm init @idomatic</code> and choose <strong>{ex.preset}</strong>.
            </dd>
          </div>
          <div>
            <dt>Scans</dt>
            <dd className="lp-card-files">
              {ex.files.map((f) => (
                <code key={f}>{f}</code>
              ))}
            </dd>
          </div>
          {writesWhat && (
            <div>
              <dt>Writes</dt>
              <dd>{writesWhat}</dd>
            </div>
          )}
          <div className="lp-card-note">
            <dt>Good to know</dt>
            <dd>{ex.note}</dd>
          </div>
        </dl>

        <figure className="lp-code">
          <figcaption>
            <span>{ex.file}</span>
            <span className="lp-views" role="group" aria-label="Show code">
              <button type="button" aria-pressed={view === "before"} onClick={() => setView("before")}>
                As written
              </button>
              <button type="button" aria-pressed={view === "after"} onClick={() => setView("after")}>
                After idomatic
              </button>
            </span>
          </figcaption>
          <pre tabIndex={0}>
            <code>{view === "after" ? markIds(ex.after, ex.attr) : ex.before}</code>
          </pre>
        </figure>

        <div className="lp-card-test">
          <span className="lp-card-tool">In {ex.tool}</span>
          <code>{ex.test}</code>
        </div>
      </div>
    </div>
  );
}
