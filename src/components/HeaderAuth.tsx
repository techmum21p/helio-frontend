"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth";

const LINK_CLASS = "text-[13px] text-neutral-600 underline-offset-4 hover:underline";

// Header sign-in entry: "Sign in" for signed-out visitors and guests,
// email + "Sign out" for registered users.
export default function HeaderAuth() {
  const { session, loading, isAnonymous, signOut } = useAuth();
  if (loading) return null;

  if (!session || isAnonymous) {
    return (
      <Link href="/login?returnTo=/" className={LINK_CLASS}>
        Sign in
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <span className="max-w-[180px] truncate text-[13px] text-neutral-500">
        {session.user.email}
      </span>
      <button type="button" onClick={() => void signOut()} className={LINK_CLASS}>
        Sign out
      </button>
    </div>
  );
}
