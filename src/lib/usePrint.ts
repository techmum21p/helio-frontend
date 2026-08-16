import { useCallback } from "react";

export function usePrint(printTargetId: string) {
  return useCallback(() => {
    document.body.setAttribute("data-print-target", printTargetId);
    const cleanup = () => {
      document.body.removeAttribute("data-print-target");
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);
    window.print();
  }, [printTargetId]);
}
