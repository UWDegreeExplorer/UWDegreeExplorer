/**
 * Integration events published by modules.
 *
 * A module announces *what happened* here; other modules subscribe in
 * their own `subscriptions.ts`. Publishers never write another module's
 * tables directly.
 */
export interface DomainEvents {
  /** A comment was created on a post (forum). */
  "forum.comment-created": {
    commentId: number;
    postId: number;
    postTitle: string | null;
    postAuthorId: number | null;
    parentCommentAuthorId: number | null;
    commenterId: number;
    /** null when the comment was posted anonymously */
    actorId: number | null;
    actorName: string;
  };
  /** A post is about to be removed; subscribers must drop references to it. */
  "forum.post-deleting": { postId: number; commentIds: number[] };

  "messaging.connect-request-sent": {
    connectRequestId: string;
    requesterId: number;
    targetUserId: number;
    postId: number;
    postTitle: string;
  };
  "messaging.connect-request-accepted": {
    connectRequestId: string;
    requesterId: number;
    accepterId: number;
    postId: number;
    conversationId: string;
  };
  "messaging.connect-request-declined": { connectRequestId: string; declinerId: number };
  "messaging.message-sent": {
    conversationId: string;
    senderId: number;
    recipientId: number;
    body: string;
  };

  "moderation.content-removed": {
    targetType: "post" | "comment";
    targetId: number;
    authorId: number | null;
    moderatorId: number;
    reason: string | null;
  };
}

export type DomainEventName = keyof DomainEvents;
