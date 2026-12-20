"use client";

import { useCallback, useEffect, useRef, type Dispatch, type SetStateAction } from "react";

/** Read-only retry: share an in-flight request and ignore responses from an old mount. */
export function useFinanceLoader<T>(load: () => Promise<T>, setData: Dispatch<SetStateAction<T>>,
  setLoading: (loading: boolean) => void, setError: (error: string | null) => void, errorMessage: string) {
  const active = useRef(false);
  const generation = useRef(0);
  const revision = useRef(0);
  const pending = useRef<Promise<void> | null>(null);

  const refresh = useCallback((): Promise<void> => {
    if (pending.current) return pending.current;
    if (!active.current) return Promise.resolve();
    const current = generation.current;
    const dataRevision = revision.current;
    setLoading(true);
    setError(null);
    const request = Promise.resolve().then(load).then((data) => {
      if (active.current && generation.current === current) {
        if (revision.current === dataRevision) setData(data);
        else setError("Records changed while loading. Try again to get the latest history.");
      }
    }).catch(() => {
      if (active.current && generation.current === current) setError(errorMessage);
    }).finally(() => {
      if (pending.current !== request) return;
      pending.current = null;
      if (active.current && generation.current === current) setLoading(false);
    });
    pending.current = request;
    return request;
  }, [load, setData, setLoading, setError, errorMessage]);

  useEffect(() => {
    active.current = true;
    void refresh();
    return () => {
      active.current = false;
      generation.current += 1;
      pending.current = null;
    };
  }, [refresh]);

  const update = useCallback((value: SetStateAction<T>) => {
    revision.current += 1;
    setData(value);
  }, [setData]);
  return { refresh, update };
}
