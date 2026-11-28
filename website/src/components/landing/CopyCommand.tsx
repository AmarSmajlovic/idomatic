"use client";

import { useState } from "react";

export default function CopyCommand({ command }: { command: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="lp-command">
      <code>
        <span className="lp-prompt" aria-hidden="true">$ </span>
        {command}
      </code>
      <button type="button" className="lp-btn lp-btn-quiet" onClick={copy}>
        {copied ? "Copied" : "Copy"}
      </button>
      <span className="lp-sr" aria-live="polite">
        {copied ? "Command copied" : ""}
      </span>
    </div>
  );
}
