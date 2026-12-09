import { db } from "@workspace/db";
import { userAuditStates } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import type { AuditStateRepository } from "../domain/ports";

export const drizzleAuditStateRepository: AuditStateRepository = {
  async load(userId) {
    const [state] = await db.select().from(userAuditStates).where(eq(userAuditStates.userId, userId)).limit(1);
    return (state as any) ?? null;
  },
  async save(userId, state) {
    const values = { ...state, updatedAt: new Date() };
    await db
      .insert(userAuditStates)
      .values({ userId, ...values } as any)
      .onConflictDoUpdate({ target: userAuditStates.userId, set: values as any });
  },
};
