"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { Session } from "@supabase/supabase-js";
import { getSupabase } from "./supabase";
import { resetConversationId } from "./conversation";
import { safeReturnTo } from "./return-to";

interface AuthValue {
  session: Session | null;
  loading: boolean;
  isAnonymous: boolean;
  signInAsGuest(): Promise<void>;
  sendMagicLink(email: string, returnTo: string): Promise<void>;
  linkEmail(email: string, returnTo: string): Promise<void>;
  signOut(): Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

function requireClient() {
  const sb = getSupabase();
  if (!sb) throw new Error("Sign-in is unavailable right now");
  return sb;
}

function redirectUrl(returnTo: string): string {
  return `${window.location.origin}${safeReturnTo(returnTo)}`;
}

export async function getAccessToken(): Promise<string | null> {
  try {
    const sb = getSupabase();
    if (!sb) return null;
    const { data } = await sb.auth.getSession();
    return data.session?.access_token ?? null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(() => getSupabase() !== null);

  useEffect(() => {
    const sb = getSupabase();
    if (!sb) return;
    let active = true;
    sb.auth
      .getSession()
      .then(({ data }) => {
        if (active) setSession(data.session);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    const { data } = sb.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setLoading(false);
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const signInAsGuest = useCallback(async () => {
    const { error } = await requireClient().auth.signInAnonymously();
    if (error) throw error;
  }, []);

  const sendMagicLink = useCallback(async (email: string, returnTo: string) => {
    const { error } = await requireClient().auth.signInWithOtp({
      email,
      options: { emailRedirectTo: redirectUrl(returnTo) },
    });
    if (error) throw error;
  }, []);

  const linkEmail = useCallback(
    async (email: string, returnTo: string) => {
      const { error } = await requireClient().auth.updateUser(
        { email },
        { emailRedirectTo: redirectUrl(returnTo) },
      );
      if (!error) return;
      const text = `${error.code ?? ""} ${error.message}`.toLowerCase();
      if (text.includes("already") || text.includes("registered") || text.includes("exists")) {
        await sendMagicLink(email, returnTo);
        return;
      }
      throw error;
    },
    [sendMagicLink],
  );

  const signOut = useCallback(async () => {
    try {
      await getSupabase()?.auth.signOut();
    } finally {
      resetConversationId();
    }
  }, []);

  const value = useMemo<AuthValue>(
    () => ({
      session,
      loading,
      isAnonymous: session?.user?.is_anonymous ?? false,
      signInAsGuest,
      sendMagicLink,
      linkEmail,
      signOut,
    }),
    [session, loading, signInAsGuest, sendMagicLink, linkEmail, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
