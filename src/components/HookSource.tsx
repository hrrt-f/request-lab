import { useState } from "react";
import type { Copy } from "../copy";
import source from "../lib/useResilientQuery.ts?raw";

export function HookSource({ t }: { t: Copy }) {
  const [label, setLabel] = useState<"copy" | "copied" | "copyFailed">("copy");
  const copyCode = () =>
    navigator.clipboard.writeText(source).then(
      () => setLabel("copied"),
      () => setLabel("copyFailed"),
    );
  return (
    <div className="source">
      <div>
        <p>{t.code}</p>
        <button type="button" onClick={copyCode}>
          {t[label]}
        </button>
      </div>
      <pre tabIndex={0} aria-label="useResilientQuery.ts">
        <code>{source}</code>
      </pre>
    </div>
  );
}
