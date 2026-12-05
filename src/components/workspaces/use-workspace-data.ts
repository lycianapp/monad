"use client";

import { useCallback, useEffect, useState } from "react";
import type { SavedRun } from "@/server/repository";

export type WorkspaceData = {
  runs: SavedRun[];
  runtime: {
    configured: boolean;
    model: string;
    provider: string;
    framework: string;
  };
};

export function useWorkspaceData(hotelId?: string) {
  const [data, setData] = useState<WorkspaceData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const refresh = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const response = await fetch(
          `/api/negotiations${hotelId ? `?hotelId=${encodeURIComponent(hotelId)}` : ""}`,
          { cache: "no-store", signal },
        );
        if (!response.ok)
          throw new Error("Could not load shared session records.");
        const result = await response.json();
        if (!signal?.aborted) {
          setData(result);
          setError(null);
        }
      } catch (cause) {
        if (!signal?.aborted)
          setError(
            cause instanceof Error ? cause.message : "Could not load records.",
          );
      }
    },
    [hotelId],
  );
  useEffect(() => {
    const abort = new AbortController();
    const initial = setTimeout(() => {
      void refresh(abort.signal);
    }, 0);
    const interval = setInterval(() => {
      void refresh(abort.signal);
    }, 1_500);
    return () => {
      abort.abort();
      clearTimeout(initial);
      clearInterval(interval);
    };
  }, [refresh]);
  return { data, error, refresh };
}
