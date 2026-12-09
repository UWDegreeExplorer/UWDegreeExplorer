import { beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { app, resetDb, signUp } from "./helpers";

beforeEach(resetDb);

describe("notifications", () => {
  it("returns 0 unread count when unauthenticated and requires auth for inbox endpoints", async () => {
    const countRes = await request(app).get("/api/notifications/unread-count");
    expect(countRes.status).toBe(200);
    expect(countRes.body.count).toBe(0);

    expect((await request(app).get("/api/notifications")).status).toBe(401);
    expect((await request(app).post("/api/notifications/read-all")).status).toBe(401);
    expect((await request(app).post("/api/notifications/1/read")).status).toBe(401);
  });

  it("delivers reply notifications, marks read, and cleans up on post deletion", async () => {
    const author = await signUp({ displayName: "Author" });
    const commenter = await signUp({ displayName: "Commenter" });

    const postRes = await author.agent
      .post("/api/posts")
      .send({ section: "academic", title: "Need advice", body: "Help", anonymous: false });
    expect(postRes.status).toBe(200);
    const postId = postRes.body.id;

    // Commenter replies -> author gets a notification
    const commentRes = await commenter.agent
      .post(`/api/posts/${postId}/comments`)
      .send({ body: "Here is a tip", anonymous: false });
    expect(commentRes.status).toBe(200);

    const unread1 = await author.agent.get("/api/notifications/unread-count");
    expect(unread1.body.count).toBe(1);

    const inbox = await author.agent.get("/api/notifications");
    expect(inbox.status).toBe(200);
    expect(inbox.body).toHaveLength(1);
    expect(inbox.body[0].type).toBe("reply_to_post");
    expect(inbox.body[0].isRead).toBe(false);

    // Mark single notification as read
    const markRes = await author.agent.post(`/api/notifications/${inbox.body[0].id}/read`);
    expect(markRes.status).toBe(200);
    expect((await author.agent.get("/api/notifications/unread-count")).body.count).toBe(0);

    // Second reply -> mark all read
    await commenter.agent
      .post(`/api/posts/${postId}/comments`)
      .send({ body: "Another tip", anonymous: false });
    expect((await author.agent.get("/api/notifications/unread-count")).body.count).toBe(1);

    await author.agent.post("/api/notifications/read-all");
    expect((await author.agent.get("/api/notifications/unread-count")).body.count).toBe(0);

    // Deleting the post cleans up its notifications via forum.post-deleting
    await author.agent.delete(`/api/posts/${postId}`);
    const afterDelete = await author.agent.get("/api/notifications");
    expect(afterDelete.body).toHaveLength(0);
  });
});
