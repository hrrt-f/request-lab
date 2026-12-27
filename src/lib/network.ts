import { searchCatalog, type SearchResult } from "./catalog";

export type Lane = "common" | "protected";
export type Speed = "fast" | "slow" | "uneven";
export type Server = "ok" | "hiccup" | "down";
export type Settings = { speed: Speed; server: Server };

export type RequestRecord = {
  id: number;
  lane: Lane;
  query: string;
  /** 1 for the first try of this search, 2 for its first retry, and so on. */
  attempt: number;
  start: number;
  end?: number;
  outcome: "pending" | "delivered" | "failed" | "cancelled";
  /** Delivered after a newer request had already left. */
  late?: boolean;
};

export function latency(query: string, speed: Speed) {
  if (speed === "fast") return 250;
  if (speed === "slow") return 1500;
  // Broad searches match more rows and take longer, so "l" answers after "lamp".
  return Math.max(500, 3300 - query.trim().length * 700);
}

/** An in-browser stand-in for a search API. It records every request it gets. */
export function createNetwork(now: () => number = () => performance.now()) {
  let settings: Settings = { speed: "uneven", server: "ok" };
  let records: RequestRecord[] = [];
  let origin = now();
  let nextId = 1;
  const timers = new Map<number, ReturnType<typeof setTimeout>>();
  const listeners = new Set<() => void>();

  const commit = (next: RequestRecord[]) => {
    records = next;
    listeners.forEach((notify) => notify());
  };
  const settle = (id: number, change: Partial<RequestRecord>) => {
    timers.delete(id);
    commit(records.map((r) => (r.id === id ? { ...r, ...change, end: now() } : r)));
  };

  function search(lane: Lane, query: string, signal?: AbortSignal) {
    const id = nextId++;
    const attempt = records.filter((r) => r.lane === lane && r.query === query).length + 1;
    const { server, speed } = settings;
    const fails = server === "down" || (server === "hiccup" && attempt <= 2);
    commit([...records, { id, lane, query, attempt, start: now(), outcome: "pending" }]);

    return new Promise<SearchResult>((resolve, reject) => {
      const cancel = () => {
        clearTimeout(timer);
        settle(id, { outcome: "cancelled" });
        reject(new DOMException("Cancelled", "AbortError"));
      };
      const timer = setTimeout(() => {
        signal?.removeEventListener("abort", cancel);
        if (fails) {
          settle(id, { outcome: "failed" });
          reject(new Error("503 Service Unavailable"));
          return;
        }
        const late = records.some((r) => r.lane === lane && r.id > id);
        settle(id, { outcome: "delivered", late });
        resolve(searchCatalog(query));
      }, latency(query, speed));
      timers.set(id, timer);
      if (signal?.aborted) cancel();
      else signal?.addEventListener("abort", cancel, { once: true });
    });
  }

  return {
    search,
    configure: (change: Partial<Settings>) => {
      settings = { ...settings, ...change };
    },
    /** Starts a new timeline and drops requests in flight, so runs never mix. */
    clear: () => {
      timers.forEach(clearTimeout);
      timers.clear();
      origin = now();
      commit([]);
    },
    origin: () => origin,
    records: () => records,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}

export type Network = ReturnType<typeof createNetwork>;
