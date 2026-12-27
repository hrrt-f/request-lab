import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { useResilientQuery, type Fetcher } from "../src/lib/useResilientQuery";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());
const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

/** Answers after the delay given for each key and honours the signal. */
function slowFetcher(delays: Record<string, number>) {
  const signals: Record<string, AbortSignal> = {};
  const fetcher = vi.fn<Fetcher<string>>((key, signal) => {
    signals[key] = signal;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => resolve(`answer ${key}`), delays[key] ?? 0);
      signal.addEventListener("abort", () => {
        clearTimeout(timer);
        reject(new DOMException("Aborted", "AbortError"));
      });
    });
  });
  return { fetcher, signals };
}

function mount<T>(fetcher: Fetcher<T>, key = "a") {
  return renderHook(({ k }) => useResilientQuery(k, fetcher), { initialProps: { k: key } });
}

test("a slow old answer never replaces a newer one", async () => {
  const { fetcher, signals } = slowFetcher({ a: 3000, b: 100 });
  const { result, rerender } = mount(fetcher);
  await advance(10);
  rerender({ k: "b" });
  expect(signals.a!.aborted).toBe(true);
  await advance(5000);
  expect(result.current).toMatchObject({ status: "success", data: "answer b", dataKey: "b" });
});

test("ignores a late answer even when the fetcher ignores the signal", async () => {
  const delays: Record<string, number> = { a: 3000, b: 100 };
  const fetcher: Fetcher<string> = (key) => new Promise((r) => setTimeout(() => r(key), delays[key]));
  const { result, rerender } = mount(fetcher);
  rerender({ k: "b" });
  await advance(5000);
  expect(result.current.data).toBe("b");
});

test("typing quickly sends only the last search", async () => {
  const { fetcher } = slowFetcher({});
  const { rerender } = mount(fetcher, "");
  await advance(10);
  for (const k of ["t", "te", "ten", "tent"]) {
    rerender({ k });
    await advance(50);
  }
  await advance(500);
  expect(fetcher.mock.calls.map(([key]) => key)).toEqual(["", "tent"]);
});

test("retries with growing waits, then succeeds", async () => {
  const fetcher = vi.fn<Fetcher<string>>().mockRejectedValueOnce(new Error()).mockRejectedValueOnce(new Error()).mockResolvedValue("ok");
  const { result } = mount(fetcher);
  await advance(0);
  expect(result.current.status).toBe("retrying");
  await advance(399);
  expect(fetcher).toHaveBeenCalledTimes(1);
  await advance(1);
  expect(fetcher).toHaveBeenCalledTimes(2);
  await advance(799);
  expect(fetcher).toHaveBeenCalledTimes(2);
  await advance(1);
  expect(result.current).toMatchObject({ status: "success", data: "ok" });
});

test("stops after three tries, keeps the last good data, and recovers by hand", async () => {
  let down = false;
  const fetcher = vi.fn<Fetcher<string>>(async (key) => {
    if (down) throw new Error();
    return key;
  });
  const { result, rerender } = mount(fetcher);
  await advance(0);
  down = true;
  rerender({ k: "b" });
  await advance(5000);
  expect(fetcher).toHaveBeenCalledTimes(4);
  expect(result.current).toMatchObject({ status: "error", data: "a", dataKey: "a" });
  down = false;
  act(() => result.current.retry());
  await advance(0);
  expect(result.current).toMatchObject({ status: "success", data: "b" });
});

test("a new search during the wait stops the pending retry", async () => {
  const fetcher = vi.fn<Fetcher<string>>(async (key) => {
    if (key === "a") throw new Error();
    return key;
  });
  const { result, rerender } = mount(fetcher);
  await advance(100);
  rerender({ k: "b" });
  await advance(5000);
  expect(fetcher.mock.calls.map(([key]) => key)).toEqual(["a", "b"]);
  expect(result.current.data).toBe("b");
});

test("unmounting cancels the request", async () => {
  const { fetcher, signals } = slowFetcher({ a: 3000 });
  const { unmount } = mount(fetcher);
  unmount();
  expect(signals.a!.aborted).toBe(true);
});
