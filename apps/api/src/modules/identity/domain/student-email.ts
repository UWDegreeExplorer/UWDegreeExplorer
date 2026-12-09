/** Pure domain rule for University of Waterloo student email verification. */
export const UWATERLOO_EMAIL_DOMAINS = ["@uwaterloo.ca", "@edu.uwaterloo.ca"] as const;

export function isUWaterlooEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  return UWATERLOO_EMAIL_DOMAINS.some((domain) => normalized.endsWith(domain));
}
