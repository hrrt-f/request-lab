import { renderHook, waitFor } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { useResilientQuery, type Fetcher } from "../src/lib/useResilientQuery";

// AbortSignal.timeout runs on a real clock, so this test does too.
test("a request that hangs is cancelled and retried", async () => {
  const fetcher = vi
    .fn<Fetcher<string>>()
    .mockImplementationOnce((_, signal) => new Promise((_, reject) => signal.addEventListener("abort", () => reject(signal.reason))))
    .mockResolvedValue("ok");
  const { result } = renderHook(() => useResilientQuery("a", fetcher, { timeoutMs: 30, backoffMs: 5 }));
  await waitFor(() => expect(result.current.data).toBe("ok"));
  expect(fetcher).toHaveBeenCalledTimes(2);
});
