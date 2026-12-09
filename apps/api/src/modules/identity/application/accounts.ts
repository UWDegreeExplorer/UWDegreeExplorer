import { db, usersTable } from "@workspace/db";
import { and, eq, ne, or, sql } from "drizzle-orm";
import { LOCKOUT_DURATION_MS, MAX_LOGIN_ATTEMPTS } from "../domain/auth-policy";

export type AccountStatus = "active" | "blocked";

export async function findAccount(userId: number) {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  return user ?? null;
}

/** Sets an account's standing. Returns the updated user, or null if it does not exist. */
export async function setAccountStatus(userId: number, status: AccountStatus, reason: string | null) {
  const [user] = await db
    .update(usersTable)
    .set({ status, blockedReason: status === "blocked" ? reason : null })
    .where(eq(usersTable.id, userId))
    .returning();
  return user ?? null;
}

/** Signs the user out of every session. */
export async function endAllSessions(userId: number): Promise<void> {
  await db.execute(sql`DELETE FROM "session" WHERE (sess->>'userId')::int = ${userId}`);
}

/** Role and standing of an account, for access decisions; null if it does not exist. */
export async function findAccountStanding(userId: number): Promise<{ isAdmin: boolean; status: string } | null> {
  const [user] = await db
    .select({ isAdmin: usersTable.isAdmin, status: usersTable.status })
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);
  return user ?? null;
}

/** Whether another account already uses this username or email. */
export async function isUsernameOrEmailTaken(username: string, email: string): Promise<boolean> {
  const [row] = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(or(eq(usersTable.username, username), eq(usersTable.email, email)))
    .limit(1);
  return Boolean(row);
}

/** Whether a verified account other than `exceptUserId` has bound this student email. */
export async function isStudentEmailClaimed(studentEmail: string, exceptUserId: number): Promise<boolean> {
  const [row] = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(
      and(
        eq(usersTable.studentEmail, studentEmail),
        eq(usersTable.isStudentVerified, true),
        ne(usersTable.id, exceptUserId),
      ),
    )
    .limit(1);
  return Boolean(row);
}

/**
 * Counts a failed sign-in in one statement, so parallel guesses cannot
 * overwrite each other's count, and locks the account at the limit.
 */
export async function recordFailedLogin(userId: number): Promise<{ locked: boolean }> {
  const [row] = await db
    .update(usersTable)
    .set({
      loginAttempts: sql`${usersTable.loginAttempts} + 1`,
      lockoutUntil: sql`CASE WHEN ${usersTable.loginAttempts} + 1 >= ${MAX_LOGIN_ATTEMPTS}
        THEN now() + make_interval(secs => ${LOCKOUT_DURATION_MS / 1000})
        ELSE ${usersTable.lockoutUntil} END`,
    })
    .where(eq(usersTable.id, userId))
    .returning({ loginAttempts: usersTable.loginAttempts });
  return { locked: (row?.loginAttempts ?? 0) >= MAX_LOGIN_ATTEMPTS };
}
