/**
 * Pure authentication & lockout rules. Zero I/O.
 */
export const MAX_LOGIN_ATTEMPTS = 5;
export const LOCKOUT_DURATION_MS = 15 * 60 * 1000;
export const MAX_VERIFICATION_ATTEMPTS = 5;

export function isAccountLocked(
  account: { lockoutUntil: Date | null },
  now: Date = new Date(),
): boolean {
  return account.lockoutUntil !== null && account.lockoutUntil.getTime() > now.getTime();
}
