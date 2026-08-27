"use client";

import { useCallback, useEffect, useState } from "react";

type State<T> = {
  data: T | null;
  loading: boolean;
  error: Error | null;
};

export function useAsyncResource<T>(
  loader: () => Promise<T>,
  deps: unknown[],
  options?: { enabled?: boolean },
) {
  const enabled = options?.enabled ?? true;
  const [state, setState] = useState<State<T>>({
    data: null,
    loading: enabled,
    error: null,
  });

  const refetch = useCallback(async () => {
    if (!enabled) {
      setState({ data: null, loading: false, error: null });
      return null;
    }
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const data = await loader();
      setState({ data, loading: false, error: null });
      return data;
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      setState({ data: null, loading: false, error });
      return null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps.concat([enabled]));

  useEffect(() => {
    void refetch();
  }, [refetch]);

  return { ...state, refetch };
}
