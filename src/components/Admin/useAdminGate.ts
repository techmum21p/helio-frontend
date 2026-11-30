"use client";

import { notFound } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { useMe } from "@/lib/hooks";

export type AdminGate =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "admin"; userId: string };

// Resolves whether the signed-in user is an admin. Signed-out users and
// non-admins get the 404 page (the backend answers 404 to them as well).
export function useAdminGate(): AdminGate {
  const { session, loading } = useAuth();
  const me = useMe();
  if (loading) return { status: "loading" };
  if (!session) notFound();
  if (me.isPending) return { status: "loading" };
  if (me.isError) {
    const err = me.error;
    if (err instanceof ApiError && (err.status === 401 || err.status === 404)) {
      notFound();
    }
    return { status: "error", message: "Could not verify admin access." };
  }
  if (!me.data.is_admin) notFound();
  return { status: "admin", userId: session.user.id };
}
