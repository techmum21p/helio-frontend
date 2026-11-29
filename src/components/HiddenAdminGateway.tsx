"use client";

import { useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";

const CLICKS_REQUIRED = 5;
const WINDOW_MS = 2000;

// Wraps the header logo. Deliberately invisible: no cursor, title, role or
// aria hints. Five clicks within WINDOW_MS (measured from the first click of
// the run) open the admin reports page; a slower run restarts the count.
export default function HiddenAdminGateway({ children }: { children: ReactNode }) {
  const router = useRouter();
  const count = useRef(0);
  const firstAt = useRef(0);

  function handleClick() {
    const now = Date.now();
    if (count.current === 0 || now - firstAt.current > WINDOW_MS) {
      count.current = 1;
      firstAt.current = now;
      return;
    }
    count.current += 1;
    if (count.current >= CLICKS_REQUIRED) {
      count.current = 0;
      router.push("/admin/reports");
    }
  }

  return (
    <span className="flex" onClick={handleClick}>
      {children}
    </span>
  );
}
