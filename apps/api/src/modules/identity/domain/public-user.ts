/**
 * Pure projection of a user record for API responses — strips credentials
 * and keeps the response shape consistent across all auth endpoints.
 */
export interface PublicUserSource {
  id: number;
  username: string;
  displayName: string;
  email: string | null;
  isAdmin: boolean;
  isStudentVerified: boolean;
  studentEmail: string | null;
  createdAt: Date;
  avatarUrl?: string | null;
  status: string;
}

export function toPublicUser(user: PublicUserSource, overrides?: { avatarUrl?: string | null }) {
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    email: user.email,
    isAdmin: user.isAdmin,
    isStudentVerified: user.isStudentVerified,
    studentEmail: user.studentEmail,
    createdAt: user.createdAt,
    avatarUrl: overrides?.avatarUrl ?? user.avatarUrl ?? null,
    status: user.status,
  };
}
