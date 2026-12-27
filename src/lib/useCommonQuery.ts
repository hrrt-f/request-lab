import { useEffect, useState } from "react";

/**
 * The version found in many codebases: fetch on every change, store whatever
 * arrives. It is wrong on purpose. Nothing cancels an old request, so a late
 * answer replaces a newer one.
 */
export function useCommonQuery<T>(key: string, fetcher: (key: string) => Promise<T>) {
  const [state, setState] = useState<{ loading: boolean; failed: boolean; data?: T; dataKey?: string }>({
    loading: true,
    failed: false,
  });

  useEffect(() => {
    setState((s) => ({ ...s, loading: true, failed: false }));
    fetcher(key)
      .then((data) => setState({ loading: false, failed: false, data, dataKey: key }))
      .catch(() => setState({ loading: false, failed: true }));
  }, [key, fetcher]);

  return state;
}
