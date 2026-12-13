import { useCallback, useEffect, useState } from "react";

/** Loads public content from the API (rooms, pool, banquet, gallery). Nothing is cached in the code. */
export function usePublicData(path) {
  const [state, setState] = useState({ loading: true, failed: false, data: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState((current) => ({ ...current, loading: true, failed: false }));
    fetch(path, { credentials: "omit", headers: { Accept: "application/json" }, signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .then((data) => {
        if (!controller.signal.aborted) setState({ loading: false, failed: false, data });
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ loading: false, failed: true, data: null });
      });
    return () => controller.abort();
  }, [path, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...state, retry };
}

/** Money shape from the API: { amount (paise), formatted: "₹4,500" }. */
export const formatRupees = (money) => (money ? money.formatted : "");
