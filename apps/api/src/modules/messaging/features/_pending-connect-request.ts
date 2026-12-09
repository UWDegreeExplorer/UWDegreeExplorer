import { db, connectRequestsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { badRequest, notFound } from "../../../shared/http/errors";

/** The connect request addressed to `userId`, if it still awaits an answer. */
export async function loadPendingRequestFor(userId: number, requestId: string) {
  const [request] = await db
    .select()
    .from(connectRequestsTable)
    .where(eq(connectRequestsTable.id, requestId))
    .limit(1);

  if (!request || request.targetUserId !== userId) throw notFound("Request not found");
  if (request.status !== "pending") throw badRequest("Request already handled");
  return request;
}
