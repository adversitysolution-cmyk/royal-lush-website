import { useEffect, useState } from "react";
import { getRoom, listRooms } from "./roomCatalogue";

export function useRoomCatalogue(slug) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const data = slug === undefined
          ? await listRooms(controller.signal)
          : await getRoom(slug, controller.signal);
        if (!controller.signal.aborted) setResult({ slug, attempt, data, failed: false });
      } catch {
        if (!controller.signal.aborted) setResult({ slug, attempt, data: null, failed: true });
      }
    }

    void load();
    return () => controller.abort();
  }, [slug, attempt]);

  const current = result?.slug === slug && result?.attempt === attempt ? result : null;
  return {
    data: current?.data ?? null,
    failed: current?.failed ?? false,
    loading: current === null,
    retry: () => setAttempt((previous) => previous + 1),
  };
}
