import { beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { sql } from "drizzle-orm";
import { app, db, resetDb, signUp } from "./helpers";

beforeEach(resetDb);

async function createPost(agent: any, extra: Record<string, unknown> = {}) {
  const res = await agent
    .post("/api/posts")
    .send({ section: "academic", title: "Hello", body: "World body", anonymous: false, ...extra });
  expect(res.status).toBe(200);
  return res.body;
}

describe("forum", () => {
  it("requires login to post", async () => {
    await request(app).post("/api/posts").send({ section: "academic", title: "t", body: "b", anonymous: false }).expect(401);
  });

  it("creates, lists, searches and reads posts", async () => {
    const u = await signUp({ displayName: "Alice" });
    const post = await createPost(u.agent);
    expect(post.authorName).toBe("Alice");
    const list = await request(app).get("/api/posts").query({ section: "academic" });
    expect(list.body).toHaveLength(1);
    expect(list.body[0]).toMatchObject({ id: post.id, commentCount: 0, likeCount: 0, isBookmarked: false });
    expect((await request(app).get("/api/posts").query({ search: "nomatch" })).body).toHaveLength(0);
    const detail = await u.agent.get(`/api/posts/${post.id}`);
    expect(detail.body.post).toMatchObject({ id: post.id, canDelete: true });
    await request(app).get("/api/posts/999999").expect(404);
  });

  it("hides anonymous author ids from other users", async () => {
    const u = await signUp();
    const post = await createPost(u.agent, { anonymous: true });
    const other = await signUp();
    const detail = await other.agent.get(`/api/posts/${post.id}`);
    expect(detail.body.post.authorId).toBeNull();
    expect(detail.body.post.authorName).toBe("Anonymous");
    expect(detail.body.post.canDelete).toBe(false);
  });

  it("comments notify the post author and parent comment author", async () => {
    const author = await signUp();
    const c1 = await signUp();
    const c2 = await signUp();
    const post = await createPost(author.agent);
    const first = await c1.agent.post(`/api/posts/${post.id}/comments`).send({ body: "first", anonymous: false });
    expect(first.status).toBe(200);
    await c2.agent.post(`/api/posts/${post.id}/comments`).send({ body: "reply", anonymous: false, parentId: first.body.id }).expect(200);

    const authorNotes = await author.agent.get("/api/notifications");
    expect(authorNotes.body.length ?? authorNotes.body.notifications?.length).toBe(2);
    const unread = await c1.agent.get("/api/notifications/unread-count");
    expect(unread.body.count).toBe(1);
    await c1.agent.post("/api/notifications/read-all").expect(200);
    expect((await c1.agent.get("/api/notifications/unread-count")).body.count).toBe(0);
  });

  it("likes and bookmarks toggle", async () => {
    const u = await signUp();
    const post = await createPost(u.agent);
    const like1 = await u.agent.post(`/api/likes/posts/${post.id}/toggle`);
    expect(like1.status).toBe(200);
    const detail = await u.agent.get(`/api/posts/${post.id}`);
    expect(detail.body.post).toMatchObject({ likeCount: 1, isLiked: true });
    expect((await u.agent.post(`/api/posts/${post.id}/bookmark`)).body.bookmarked).toBe(true);
    const bm = await u.agent.get("/api/posts/bookmarks");
    expect(bm.status).toBe(200);
    expect(bm.body.length).toBe(1);
    expect((await u.agent.post(`/api/posts/${post.id}/bookmark`)).body.bookmarked).toBe(false);
  });

  it("only author or admin may delete posts and comments", async () => {
    const author = await signUp();
    const other = await signUp();
    const admin = await signUp({ admin: true });
    const post = await createPost(author.agent);
    const c = await other.agent.post(`/api/posts/${post.id}/comments`).send({ body: "x", anonymous: false });
    await author.agent.delete(`/api/comments/${c.body.id}`).expect((r) => expect([403, 200]).toContain(r.status));
    await other.agent.delete(`/api/posts/${post.id}`).expect(403);
    await other.agent.post(`/api/posts/${post.id}/report`).send({ reason: "spam" }).expect(200);
    await admin.agent.delete(`/api/posts/${post.id}`).expect(200);
    await request(app).get(`/api/posts/${post.id}`).expect(404);
    const { rows } = await (db as any).execute(sql`SELECT status FROM reports`);
    expect(rows.map((r: any) => r.status)).toEqual(["resolved"]);
    expect((await author.agent.get("/api/notifications")).body).toHaveLength(0);
  });

  it("reports a post once", async () => {
    const u = await signUp();
    const post = await createPost(u.agent);
    const r = await signUp();
    await r.agent.post(`/api/posts/${post.id}/report`).send({ reason: "spam" }).expect(200);
    await r.agent.post(`/api/posts/${post.id}/report`).send({ reason: "spam" }).expect(409);
  });

  it("saves and deletes drafts per user", async () => {
    const u = await signUp();
    const other = await signUp();
    const d = await u.agent.post("/api/drafts").send({ title: "draft", body: "b" });
    expect(d.status).toBe(200);
    expect((await u.agent.get("/api/drafts")).body).toHaveLength(1);
    expect((await other.agent.get("/api/drafts")).body).toHaveLength(0);
    await other.agent.delete(`/api/drafts/${d.body.id}`).expect(404);
    await u.agent.delete(`/api/drafts/${d.body.id}`).expect(200);
  });

  it("rejects invalid IDs and comments on missing posts", async () => {
    const u = await signUp();
    await u.agent.post("/api/posts/not-a-number/comments").send({ body: "hi", anonymous: false }).expect(400);
    await u.agent.post("/api/posts/999999/comments").send({ body: "hi", anonymous: false }).expect(404);
    await u.agent.delete("/api/posts/not-a-number").expect(400);
    await u.agent.delete("/api/drafts/not-a-number").expect(400);
  });

  it("serves section stats and activity", async () => {
    const u = await signUp();
    await createPost(u.agent);
    const s = await request(app).get("/api/stats/sections");
    expect(s.status).toBe(200);
    expect((await u.agent.get("/api/posts/activity")).status).toBe(200);
    expect((await request(app).get("/api/healthz")).status).toBe(200);
  });
});
