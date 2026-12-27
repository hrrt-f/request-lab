import { useCallback, useEffect, useRef, useState } from "react";

export type Fetcher<T> = (key: string, signal: AbortSignal) => Promise<T>;

type State<T> = {
  status: "loading" | "retrying" | "success" | "error";
  /** The last good answer. It stays while a newer one loads or fails. */
  data?: T;
  /** The key that `data` answers, so the screen can say when it is old. */
  dataKey?: string;
};

type Options = {
  debounceMs?: number;
  timeoutMs?: number;
  maxAttempts?: number;
  backoffMs?: number;
};

/** Pass a stable `fetcher` (module scope or useCallback). */
export function useResilientQuery<T>(
  key: string,
  fetcher: Fetcher<T>,
  { debounceMs = 120, timeoutMs = 8000, maxAttempts = 3, backoffMs = 400 }: Options = {},
) {
  const [state, setState] = useState<State<T>>({ status: "loading" });
  const [run, setRun] = useState(0);
  const lastKey = useRef(key);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const typed = lastKey.current !== key;
    lastKey.current = key;

    async function load() {
      setState((s) => ({ ...s, status: "loading" }));
      if (typed) await sleep(debounceMs, signal);

      for (let attempt = 1; !signal.aborted; attempt++) {
        try {
          const limit = AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)]);
          const data = await fetcher(key, limit);
          if (!signal.aborted) setState({ status: "success", data, dataKey: key });
          return;
        } catch {
          if (signal.aborted) return;
          if (attempt >= maxAttempts) {
            setState((s) => ({ ...s, status: "error" }));
            return;
          }
          setState((s) => ({ ...s, status: "retrying" }));
          await sleep(backoffMs * 2 ** (attempt - 1), signal);
        }
      }
    }

    void load();
    // A new key, a manual retry or an unmount cancels everything above.
    return () => controller.abort();
  }, [key, run, fetcher, debounceMs, timeoutMs, maxAttempts, backoffMs]);

  const retry = useCallback(() => setRun((n) => n + 1), []);
  return { ...state, retry };
}

function sleep(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    if (signal.aborted) return resolve();
    const done = () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", done);
      resolve();
    };
    const timer = setTimeout(done, ms);
    signal.addEventListener("abort", done);
  });
}
