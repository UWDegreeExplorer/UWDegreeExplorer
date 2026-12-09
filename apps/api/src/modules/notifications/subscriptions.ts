/**
 * Turns other modules' events into inbox notifications.
 * This is the only place outside this module's slices that writes notifications.
 */
import { notificationsTable } from "@workspace/db";
import { and, eq } from "drizzle-orm";
import { subscribe } from "../../shared/events/event-bus";

let registered = false;

export function registerNotificationSubscriptions(): void {
  if (registered) return;
  registered = true;

  subscribe("forum.comment-created", async (e, { db }) => {
  // Never notify the commenter, and never notify the same person twice.
  const notified = new Set<number>([e.commenterId]);

  if (e.postAuthorId && !notified.has(e.postAuthorId)) {
    await db.insert(notificationsTable).values({
      userId: e.postAuthorId,
      actorId: e.actorId,
      actorName: e.actorName,
      type: "reply_to_post",
      postId: e.postId,
      postTitle: e.postTitle,
      commentId: e.commentId,
    });
    notified.add(e.postAuthorId);
  }

  if (e.parentCommentAuthorId && !notified.has(e.parentCommentAuthorId)) {
    await db.insert(notificationsTable).values({
      userId: e.parentCommentAuthorId,
      actorId: e.actorId,
      actorName: e.actorName,
      type: "reply_to_comment",
      postId: e.postId,
      postTitle: e.postTitle || "Post",
      commentId: e.commentId,
    });
  }
});

subscribe("forum.post-deleting", async (e, { db }) => {
  await db.delete(notificationsTable).where(eq(notificationsTable.postId, e.postId));
});

subscribe("messaging.connect-request-sent", async (e, { db }) => {
  await db.insert(notificationsTable).values({
    userId: e.targetUserId,
    actorId: e.requesterId,
    type: "connect_request",
    postId: e.postId,
    postTitle: e.postTitle,
    actorName: "Someone", // the requester stays anonymous until accepted
    connectRequestId: e.connectRequestId,
  });
});

async function markConnectRequestRead(db: any, userId: number, connectRequestId: string) {
  await db
    .update(notificationsTable)
    .set({ isRead: true })
    .where(and(eq(notificationsTable.userId, userId), eq(notificationsTable.connectRequestId, connectRequestId)));
}

subscribe("messaging.connect-request-accepted", async (e, { db }) => {
  await markConnectRequestRead(db, e.accepterId, e.connectRequestId);
  await db.insert(notificationsTable).values({
    userId: e.requesterId,
    actorId: e.accepterId,
    type: "connect_accepted",
    postId: e.postId,
    actorName: "User",
    conversationId: e.conversationId,
  });
});

subscribe("messaging.connect-request-declined", async (e, { db }) => {
  await markConnectRequestRead(db, e.declinerId, e.connectRequestId);
});

  subscribe("messaging.message-sent", async (e, { db }) => {
    await db.insert(notificationsTable).values({
      userId: e.recipientId,
      actorId: e.senderId,
      type: "dm_message",
      conversationId: e.conversationId,
      actorName: "Someone",
      metadata: { excerpt: e.body.slice(0, 50) },
    });
  });
}
