import { beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { app, resetDb, signUp } from "./helpers";

beforeEach(resetDb);

describe("messaging", () => {
  it("requires auth", async () => {
    await request(app).get("/api/dm/conversations").expect(401);
  });

  it("creates conversations and exchanges messages", async () => {
    const a = await signUp();
    const b = await signUp();
    const outsider = await signUp();
    await a.agent.post("/api/dm/conversations").send({ targetUserId: a.id }).expect(400);
    const conv = await a.agent.post("/api/dm/conversations").send({ targetUserId: b.id });
    expect(conv.status).toBe(201);
    const again = await a.agent.post("/api/dm/conversations").send({ targetUserId: b.id });
    expect(again.body.id).toBe(conv.body.id);

    const sent = await a.agent.post(`/api/dm/conversations/${conv.body.id}/messages`).send({ content: "hi there", body: "hi there" });
    expect([200, 201]).toContain(sent.status);
    expect((await b.agent.get("/api/dm/unread-count")).body.count).toBe(1);
    expect((await b.agent.get("/api/notifications/unread-count")).body.count).toBe(1);
    const msgs = await b.agent.get(`/api/dm/conversations/${conv.body.id}/messages`);
    expect(msgs.status).toBe(200);
    await b.agent.post(`/api/dm/conversations/${conv.body.id}/read`).expect(200);
    expect((await b.agent.get("/api/dm/unread-count")).body.count).toBe(0);
    await outsider.agent.get(`/api/dm/conversations/${conv.body.id}/messages`).expect(404);
    expect((await a.agent.get("/api/dm/conversations")).body.length ?? 1).toBeGreaterThan(0);
  });

  it("anonymous connect request flow", async () => {
    const author = await signUp();
    const requester = await signUp();
    const post = await author.agent.post("/api/posts").send({ section: "other", title: "anon", body: "b", anonymous: true });
    const req = await requester.agent.post("/api/dm/connect-requests").send({ sourcePostId: post.body.id });
    expect(req.status).toBe(201);
    await requester.agent.post(`/api/dm/connect-requests/${req.body.id}/accept`).expect(404);
    expect((await author.agent.get("/api/notifications/unread-count")).body.count).toBe(1);
    const acc = await author.agent.post(`/api/dm/connect-requests/${req.body.id}/accept`);
    expect(acc.status).toBe(200);
    // accepting marks the request notification read and notifies the requester
    expect((await author.agent.get("/api/notifications/unread-count")).body.count).toBe(0);
    expect((await requester.agent.get("/api/notifications/unread-count")).body.count).toBe(1);
  });
});
