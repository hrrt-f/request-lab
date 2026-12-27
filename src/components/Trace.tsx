import { useEffect, useState } from "react";
import type { Copy } from "../copy";
import type { RequestRecord } from "../lib/network";

type Props = { records: RequestRecord[]; origin: number; span: number; now: number; t: Copy };

export function Trace({ records, origin, span, now, t }: Props) {
  return (
    <div className="trace">
      <h3>{t.trace}</h3>
      {records.length === 0 && <p>{t.traceEmpty}</p>}
      <ol>
        {records.slice(-6).map((r) => {
          const kind = r.late ? "late" : r.outcome;
          return (
            <li key={r.id} data-kind={kind}>
              <span className="label">
                <b>{r.query.trim() || t.everything}</b>
                {r.attempt > 1 && ` ${t.attempt(r.attempt)}`}
              </span>
              <span className="outcome">{t.outcomes[kind]}</span>
              <span className="track" aria-hidden="true">
                <i
                  style={{
                    left: `${((r.start - origin) / span) * 100}%`,
                    width: `${(((r.end ?? now) - r.start) / span) * 100}%`,
                  }}
                />
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** The current time, refreshed every frame while `running`. */
export function useNow(running: boolean) {
  const [now, setNow] = useState(() => performance.now());
  useEffect(() => {
    if (!running) return;
    let frame = requestAnimationFrame(function tick() {
      setNow(performance.now());
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [running]);
  return now;
}
