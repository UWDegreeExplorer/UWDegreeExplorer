/**
 * The person making a request, as far as access rules care.
 *
 * There are two global roles: every signed-in account is a member, and
 * accounts with `isAdmin` are administrators. Roles scoped to one resource
 * (e.g. the managers of a project) belong to the module that owns that
 * resource and are decided by its own domain rules, which receive a Viewer.
 */
export interface Viewer {
  id: number;
  isAdmin: boolean;
}

export interface AccountStanding {
  isAdmin: boolean;
  status: string;
}

export type ViewerResolution =
  | { kind: "anonymous" }
  | { kind: "blocked" }
  | { kind: "signed-in"; viewer: Viewer };

/** Decides who a session belongs to from the stored account standing. */
export function resolveViewer(userId: number | undefined, standing: AccountStanding | null): ViewerResolution {
  if (!userId || !standing) return { kind: "anonymous" };
  if (standing.status === "blocked") return { kind: "blocked" };
  return { kind: "signed-in", viewer: { id: userId, isAdmin: standing.isAdmin } };
}
