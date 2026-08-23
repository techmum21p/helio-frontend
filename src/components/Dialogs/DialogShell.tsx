"use client";

import { createPortal } from "react-dom";

export interface DialogShellProps {
  open: boolean;
  onClose: () => void;
  kicker?: string;
  title: string;
  children: React.ReactNode;
  footer: React.ReactNode; // Close + action buttons row
  /**
   * When set, wires this dialog into the shared print mechanism
   * (see `lib/usePrint.ts`): the backdrop — the element that's
   * actually portaled to a direct child of <body> — gets
   * `data-print-root` and `id={printTargetId}`, so a caller's
   * `usePrint(printTargetId)` correctly isolates this dialog when
   * printing. Optional: dialogs that never print can omit it.
   */
  printTargetId?: string;
}

export default function DialogShell({
  open,
  onClose,
  kicker,
  title,
  children,
  footer,
  printTargetId,
}: DialogShellProps) {
  if (!open) return null;
  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: "rgba(32,31,29,.34)" }}
      onClick={onClose}
      {...(printTargetId ? { "data-print-root": "", id: printTargetId } : {})}
    >
      <div
        className="w-full max-w-2xl rounded-lg bg-white shadow-lg"
        style={{ padding: "30px 36px" }}
        onClick={(e) => e.stopPropagation()}
      >
        {kicker && (
          <p
            className="mb-1 text-[11px] font-medium uppercase tracking-[0.14em]"
            style={{ color: "var(--color-accent)" }}
          >
            {kicker}
          </p>
        )}
        <h2 className="text-[30px] font-medium">{title}</h2>
        <div className="mt-4">{children}</div>
        <div className="my-5 border-t print:hidden" style={{ borderColor: "var(--color-hairline)" }} />
        <div className="flex items-center justify-end gap-3 print:hidden">{footer}</div>
      </div>
    </div>,
    document.body
  );
}
