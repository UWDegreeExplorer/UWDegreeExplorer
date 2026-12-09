/**
 * Admin authentication uses the main site's session cookie:
 * sign in with POST /api/auth/login, then GET /api/auth/me must report an
 * administrator. The API enforces admin access on every /api/admin route;
 * this module only drives the UI.
 */
import { useQueryClient } from "@tanstack/react-query";
import {
  ApiError,
  getGetCurrentUserQueryKey,
  loginUser,
  logoutUser,
  useGetCurrentUser,
} from "@workspace/api-client-react";

/** The signed-in administrator, or null. */
export function useAdminSession() {
  const query = useGetCurrentUser({ query: { queryKey: getGetCurrentUserQueryKey(), staleTime: 60_000, retry: false } });
  const user = query.data?.user?.isAdmin ? query.data.user : null;
  return { user, isLoading: query.isLoading };
}

export type LoginResult = { ok: true } | { ok: false; message: string };

function serverMessage(err: unknown): string | null {
  if (err instanceof ApiError) {
    const data = err.data as { message?: unknown } | null;
    if (typeof data?.message === "string") return data.message;
  }
  return null;
}

export async function login(identifier: string, password: string, recaptchaToken: string): Promise<LoginResult> {
  try {
    const user = await loginUser({ identifier, password, recaptchaToken });
    if (!user.isAdmin) {
      await logout();
      return { ok: false, message: "This account is not an administrator" };
    }
    return { ok: true };
  } catch (err) {
    if (err instanceof ApiError) return { ok: false, message: serverMessage(err) ?? "Invalid credentials" };
    return { ok: false, message: "Could not reach the server" };
  }
}

export async function logout(): Promise<void> {
  await logoutUser().catch(() => {});
}

/** Refreshes the cached session after login/logout. */
export function useRefreshSession() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: getGetCurrentUserQueryKey() });
}
