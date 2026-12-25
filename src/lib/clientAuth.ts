"use client";

/**
 * Client-side session mirror. The httpOnly cookie is the source of truth;
 * this localStorage copy lets the UI render the right role instantly on reload.
 */
export type ClientAuth = { role: "admin" | "user"; id?: string; name?: string };

const KEY = "billpro_auth";

export function saveAuth(auth: ClientAuth) {
  try {
    localStorage.setItem(KEY, JSON.stringify(auth));
  } catch {
    /* storage unavailable (private mode) – cookie still works */
  }
}

export function readAuth(): ClientAuth | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as ClientAuth) : null;
  } catch {
    return null;
  }
}

export function clearAuth() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

/** Ends the session on the server and in storage, then does a hard navigation to the given page. */
export async function logoutTo(path: string) {
  try {
    await fetch("/api/auth/logout", { method: "POST" });
  } finally {
    clearAuth();
    window.location.replace(path);
  }
}
