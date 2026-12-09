import { beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { app, resetDb, signUp } from "./helpers";

beforeEach(resetDb);

async function seed() {
  const admin = await signUp({ admin: true });
  const author = await signUp({ displayName: "Author" });
  const reporter = await signUp();
  const post = (await author.agent.post("/api/posts").send({ section: "academic", title: "Bad post", body: "spam", anonymous: false })).body;
  const comment = (await reporter.agent.post(`/api/posts/${post.id}/comments`).send({ body: "a comment", anonymous: false })).body;
  return { admin, author, reporter, post, comment };
}

describe("admin console API", () => {
  it("requires an administrator session", async () => {
    const { author } = await seed();
    await request(app).get("/api/admin/stats/overview").expect(401);
    await author.agent.get("/api/admin/stats/overview").expect(403);
  });

  it("serves dashboard stats, sections, daily series and activity", async () => {
    const { admin } = await seed();
    const o = (await admin.agent.get("/api/admin/stats/overview")).body;
    expect(o).toMatchObject({ totalUsers: 3, activeUsers: 3, totalPosts: 1, totalComments: 1, openReports: 0 });
    const sections = (await admin.agent.get("/api/admin/stats/sections")).body;
    expect(sections.find((s: any) => s.section === "academic")).toMatchObject({ postCount: 1, commentCount: 1 });
    expect((await admin.agent.get("/api/admin/stats/daily")).body).toHaveLength(14);
    expect((await admin.agent.get("/api/admin/activity")).body.length).toBeGreaterThan(0);
    expect((await admin.agent.get("/api/admin/sections")).body.map((s: any) => s.slug)).toContain("academic");
  });

  it("flags reported posts, hides and restores them", async () => {
    const { admin, reporter, post } = await seed();
    await reporter.agent.post(`/api/posts/${post.id}/report`).send({ reason: "spam" }).expect(200);

    const flagged = (await admin.agent.get("/api/admin/posts").query({ status: "flagged" })).body;
    expect(flagged.items).toHaveLength(1);
    expect(flagged.items[0]).toMatchObject({ id: post.id, status: "flagged", flagCount: 1, commentCount: 1, author: { name: "Author" } });

    const hidden = (await admin.agent.post(`/api/admin/posts/${post.id}/hide`)).body;
    expect(hidden.status).toBe("hidden");
    await request(app).get(`/api/posts/${post.id}`).expect(404);
    expect((await request(app).get("/api/posts")).body).toHaveLength(0);
    expect((await admin.agent.get("/api/admin/stats/overview")).body).toMatchObject({ hiddenPosts: 1, openReports: 0 });

    expect((await admin.agent.post(`/api/admin/posts/${post.id}/restore`)).body.status).toBe("visible");
    await request(app).get(`/api/posts/${post.id}`).expect(200);
  });

  it("shows post detail with comments and deletes posts", async () => {
    const { admin, post } = await seed();
    const detail = (await admin.agent.get(`/api/admin/posts/${post.id}`)).body;
    expect(detail.post.id).toBe(post.id);
    expect(detail.comments).toHaveLength(1);
    await admin.agent.delete(`/api/admin/posts/${post.id}`).expect(204);
    await admin.agent.get(`/api/admin/posts/${post.id}`).expect(404);
    await admin.agent.delete(`/api/admin/posts/${post.id}`).expect(404);
  });

  it("lists and deletes comments", async () => {
    const { admin, comment, post } = await seed();
    const list = (await admin.agent.get("/api/admin/comments").query({ postId: post.id })).body;
    expect(list.items[0]).toMatchObject({ id: comment.id, postTitle: "Bad post", status: "visible" });
    await admin.agent.delete(`/api/admin/comments/${comment.id}`).expect(204);
    expect((await admin.agent.get("/api/admin/comments").query({ status: "hidden" })).body.total).toBe(1);
    expect((await request(app).get(`/api/posts/${post.id}`)).body.comments).toHaveLength(0);
  });

  it("blocks and unblocks users, ending their sessions", async () => {
    const { admin, author } = await seed();
    const users = (await admin.agent.get("/api/admin/users").query({ search: "Author" })).body;
    expect(users.items).toHaveLength(1);
    expect(users.items[0]).toMatchObject({ id: author.id, role: "member", postCount: 1 });

    const blocked = (await admin.agent.post(`/api/admin/users/${author.id}/block`).query({ reason: "spam" })).body;
    expect(blocked).toMatchObject({ status: "blocked", blockedReason: "spam" });
    expect((await author.agent.get("/api/auth/me")).body.user).toBeNull();
    await request(app).post("/api/auth/login").send({ identifier: author.username, password: author.password, recaptchaToken: "t" }).expect(403);
    expect((await admin.agent.get("/api/admin/users").query({ status: "blocked" })).body.total).toBe(1);

    expect((await admin.agent.post(`/api/admin/users/${author.id}/unblock`)).body.status).toBe("active");
    await request(app).post("/api/auth/login").send({ identifier: author.username, password: author.password, recaptchaToken: "t" }).expect(200);

    const detail = (await admin.agent.get(`/api/admin/users/${author.id}`)).body;
    expect(detail.recentPosts).toHaveLength(1);
  });

  it("refuses to block administrators or yourself", async () => {
    const { admin } = await seed();
    const other = await signUp({ admin: true });
    await admin.agent.post(`/api/admin/users/${admin.id}/block`).expect(409);
    await admin.agent.post(`/api/admin/users/${other.id}/block`).expect(409);
  });

  it("lists and dismisses reports", async () => {
    const { admin, reporter, post, comment } = await seed();
    await reporter.agent.post(`/api/posts/${post.id}/report`).send({ reason: "spam" }).expect(200);
    await reporter.agent.post(`/api/comments/${comment.id}/report`).send({ reason: "rude" }).expect(200);
    const reports = (await admin.agent.get("/api/admin/reports")).body;
    expect(reports).toHaveLength(2);
    const postReport = reports.find((r: any) => r.targetType === "post");
    expect(postReport.post.title).toBe("Bad post");
    expect((await admin.agent.post(`/api/admin/reports/${postReport.id}/dismiss`)).body.status).toBe("dismissed");
    await admin.agent.post("/api/admin/reports/99999/dismiss").expect(404);
  });
});
