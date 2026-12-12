import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { getVersion, subscribe } from "./mock/store";

/**
 * Load data from an API function and reload automatically after any mutation.
 *   const { data, loading, error, reload } = useApi(() => listRooms(), []);
 */
export function useApi(fn, deps = []) {
  const version = useSyncExternalStore(subscribe, getVersion);
  const [state, setState] = useState({ data: undefined, loading: true, error: null });
  const fnRef = useRef(fn);
  fnRef.current = fn;

  const run = useCallback(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    fnRef.current()
      .then((data) => alive && setState({ data, loading: false, error: null }))
      .catch((error) => alive && setState((s) => ({ ...s, loading: false, error })));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => run(), [run, version]);

  return { ...state, reload: run };
}

/**
 * Wrap a mutation with pending/error state.
 *   const save = useMutation(updateRoom);  await save.run(id, patch)
 */
export function useMutation(fn) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(null);
  const run = useCallback(
    async (...args) => {
      setPending(true);
      setError(null);
      try {
        return await fn(...args);
      } catch (e) {
        setError(e);
        throw e;
      } finally {
        setPending(false);
      }
    },
    [fn]
  );
  return { run, pending, error, reset: () => setError(null) };
}
