"use client";

import { useCallback, useEffect, useState, type PointerEvent as ReactPointerEvent } from "react";

interface UseResizableOptions {
  axis: "x" | "y";
  defaultSize: number;
  min: number;
  max: number;
  storageKey: string;
  // Drag handles on a top/left edge move opposite to size growth
  // (e.g. dragging the chat drawer's top edge up should grow its height).
  invert?: boolean;
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function useResizable({ axis, defaultSize, min, max, storageKey, invert = false }: UseResizableOptions) {
  const [size, setSize] = useState(defaultSize);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(storageKey);
      const parsed = stored != null ? Number(stored) : NaN;
      // Restoring from localStorage must happen after mount: reading it in a
      // lazy useState initializer would mismatch the statically exported HTML
      // (which always renders defaultSize) and cause a hydration error.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (!Number.isNaN(parsed)) setSize(clamp(parsed, min, max));
    } catch {
      // localStorage unavailable (private mode, SSR) — fall back to default
    }
    // Only read persisted size once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  const startDrag = useCallback(
    (e: ReactPointerEvent) => {
      e.preventDefault();
      const startPos = axis === "x" ? e.clientX : e.clientY;
      const startSize = size;

      function onMove(ev: PointerEvent) {
        const pos = axis === "x" ? ev.clientX : ev.clientY;
        const rawDelta = pos - startPos;
        const delta = invert ? -rawDelta : rawDelta;
        setSize(clamp(startSize + delta, min, max));
      }

      function onUp() {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        setSize((s) => {
          try {
            window.localStorage.setItem(storageKey, String(s));
          } catch {
            // ignore
          }
          return s;
        });
      }

      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    },
    [axis, size, min, max, invert, storageKey]
  );

  return { size, startDrag };
}
