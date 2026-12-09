/**
 * Admin authentication uses the main site's session cookie:
 * sign in with POST /api/auth/login, then GET /api/auth/me must report an
 * administrator. The API enforces admin access on every /api/admin route;
 * this module only drives the UI.
 */
import { useQuery, useQueryClient } from "@tanstack/react-query";

const apiUrl = () => import.meta.env.VITE_API_URL || "";

export interface AdminUser {
  id: number;
  username: string;
  displayName: string;
  isAdmin: boolean;
}

const SESSION_KEY = ["admin-session"] as const;

async function fetchCurrentUser(): Promise<AdminUser | null> {
  const res = await fetch(`${apiUrl()}/api/auth/me`, { credentials: "include" });
  if (!res.ok) return null;
  const data = await res.json();
  return data.user ?? null;
}

/** The signed-in administrator, or null. */
export function useAdminSession() {
  const query = useQuery({ queryKey: SESSION_KEY, queryFn: fetchCurrentUser, staleTime: 60_000 });
  const user = query.data?.isAdmin ? query.data : null;
  return { user, isLoading: query.isLoading };
}

export type LoginResult = { ok: true } | { ok: false; message: string };

export async function login(identifier: string, password: string, recaptchaToken: string): Promise<LoginResult> {
  try {
    const res = await fetch(`${apiUrl()}/api/auth/login`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier, password, recaptchaToken }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, message: data.message || "Invalid credentials" };
    if (!data.isAdmin) {
      await logout();
      return { ok: false, message: "This account is not an administrator" };
    }
    return { ok: true };
  } catch {
    return { ok: false, message: "Could not reach the server" };
  }
}

export async function logout(): Promise<void> {
  await fetch(`${apiUrl()}/api/auth/logout`, { method: "POST", credentials: "include" }).catch(() => {});
}

/** Refreshes the cached session after login/logout. */
export function useRefreshSession() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: SESSION_KEY });
}
