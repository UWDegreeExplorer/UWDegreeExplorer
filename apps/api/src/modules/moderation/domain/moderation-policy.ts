import { RuleViolationError } from "../../../shared/errors";
/**
 * Moderation rules. Pure functions — no I/O.
 */

import type { ContentStatus } from "../../forum/public";

/** Status shown to moderators: visible content with open reports is "flagged". */
export type DisplayStatus = ContentStatus | "flagged";

export function displayStatus(stored: string, openReports: number): DisplayStatus {
  if (stored === "hidden") return "hidden";
  return openReports > 0 ? "flagged" : "visible";
}

export type UserRole = "admin" | "member";
export const roleOf = (u: { isAdmin: boolean }): UserRole => (u.isAdmin ? "admin" : "member");

export class ModerationRuleViolation extends RuleViolationError {}

/** Administrators cannot block themselves or other administrators. */
export function assertCanBlock(actorId: number, target: { id: number; isAdmin: boolean }): void {
  if (target.id === actorId) throw new ModerationRuleViolation("You cannot block yourself");
  if (target.isAdmin) throw new ModerationRuleViolation("Administrators cannot be blocked");
}

export type ReportStatus = "pending" | "resolved" | "dismissed";
