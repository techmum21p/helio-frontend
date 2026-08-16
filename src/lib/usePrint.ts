import { useCallback } from "react";

// Class applied only to the element being printed (the one whose
// `data-print-root` value matches this call's `printTargetId`), never to
// the other `[data-print-root]` elements that may also be mounted (e.g.
// ChatDrawer's bar is always mounted once data has loaded). The print CSS
// in globals.css hides everything under <body> except `.print-active`, so
// components that merely carry `data-print-root` but aren't the current
// print target stay hidden.
const PRINT_ACTIVE_CLASS = "print-active";

/** Collapse whitespace/punctuation (e.g. "City of Cebu (Not a Province)") into filename-safe underscores. */
export function filenameSafe(value: string): string {
  return value
    .replace(/[^A-Za-z0-9]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "");
}

/**
 * @param getFilename Optional — computes the suggested filename (no
 * extension) at print time. Browsers use `document.title` as the default
 * filename in the "Save as PDF" dialog, so we swap it in just before
 * `window.print()` and restore it on `afterprint`.
 */
export function usePrint(printTargetId: string, getFilename?: () => string) {
  return useCallback(() => {
    const target = document.getElementById(printTargetId);
    document.body.setAttribute("data-print-target", printTargetId);
    target?.classList.add(PRINT_ACTIVE_CLASS);
    const originalTitle = document.title;
    if (getFilename) document.title = getFilename();
    const cleanup = () => {
      document.body.removeAttribute("data-print-target");
      target?.classList.remove(PRINT_ACTIVE_CLASS);
      document.title = originalTitle;
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);
    window.print();
  }, [printTargetId, getFilename]);
}
