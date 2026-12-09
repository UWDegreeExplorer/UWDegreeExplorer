import { db, usersTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";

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

export async function isAdministrator(userId: number): Promise<boolean> {
  const [user] = await db.select({ isAdmin: usersTable.isAdmin }).from(usersTable).where(eq(usersTable.id, userId)).limit(1);
  return user?.isAdmin ?? false;
}

export async function isActiveAdministrator(userId: number): Promise<boolean> {
  const [user] = await db
    .select({ isAdmin: usersTable.isAdmin, status: usersTable.status })
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);
  return Boolean(user?.isAdmin && user.status !== "blocked");
}

export async function isAccountBlocked(userId: number): Promise<boolean> {
  const [user] = await db
    .select({ status: usersTable.status })
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);
  return user?.status === "blocked";
}
