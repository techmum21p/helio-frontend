import { useCallback } from "react";

// Class applied only to the element being printed (the one whose
// `data-print-root` value matches this call's `printTargetId`), never to
// the other `[data-print-root]` elements that may also be mounted (e.g.
// ChatDrawer's bar is always mounted once data has loaded). The print CSS
// in globals.css hides everything under <body> except `.print-active`, so
// components that merely carry `data-print-root` but aren't the current
// print target stay hidden.
const PRINT_ACTIVE_CLASS = "print-active";

export function usePrint(printTargetId: string) {
  return useCallback(() => {
    const target = document.getElementById(printTargetId);
    document.body.setAttribute("data-print-target", printTargetId);
    target?.classList.add(PRINT_ACTIVE_CLASS);
    const cleanup = () => {
      document.body.removeAttribute("data-print-target");
      target?.classList.remove(PRINT_ACTIVE_CLASS);
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);
    window.print();
  }, [printTargetId]);
}
