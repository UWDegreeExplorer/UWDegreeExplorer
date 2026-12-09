import { beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { app, resetDb, signUp, latestCode } from "./helpers";

beforeEach(resetDb);

describe("identity", () => {
  it("registers, reads /me, logs out", async () => {
    const u = await signUp();
    const me = await u.agent.get("/api/auth/me");
    expect(me.body.user).toMatchObject({ id: u.id, username: u.username, isAdmin: false });
    expect(me.body.user.passwordHash).toBeUndefined();
    await u.agent.post("/api/auth/logout").expect(200);
    expect((await u.agent.get("/api/auth/me")).body.user).toBeNull();
  });

  it("rejects duplicate registration", async () => {
    const u = await signUp();
    const res = await request(app)
      .post("/api/auth/register")
      .send({ username: u.username, displayName: "x", email: "other@example.com", password: "password123" });
    expect(res.status).toBe(409);
  });

  it("logs in with username or email and locks after 5 failures", async () => {
    const u = await signUp();
    const a = request.agent(app);
    await a.post("/api/auth/login").send({ identifier: u.email, password: u.password, recaptchaToken: "t" }).expect(200);
    for (let i = 0; i < 4; i++) {
      await request(app).post("/api/auth/login").send({ identifier: u.username, password: "wrong", recaptchaToken: "t" }).expect(401);
    }
    const locked = await request(app).post("/api/auth/login").send({ identifier: u.username, password: "wrong", recaptchaToken: "t" });
    expect(locked.status).toBe(401);
    expect(locked.body.message).toMatch(/locked/i);

    // Even the correct password must be rejected while locked out.
    const stillLocked = await request(app).post("/api/auth/login").send({ identifier: u.username, password: u.password, recaptchaToken: "t" });
    expect(stillLocked.status).toBe(401);
    expect(stillLocked.body.message).toMatch(/locked/i);
  });

  it("updates profile and changes password", async () => {
    const u = await signUp();
    const upd = await u.agent.patch("/api/auth/me").send({ displayName: "Renamed" });
    expect(upd.status).toBe(200);
    expect(upd.body.displayName).toBe("Renamed");
    expect(upd.body.passwordHash).toBeUndefined();
    await u.agent.post("/api/auth/change-password").send({ currentPassword: "bad", newPassword: "newpass1" }).expect(400);
    await u.agent.post("/api/auth/change-password").send({ currentPassword: u.password, newPassword: "newpass1" }).expect(200);
    await request(app).post("/api/auth/login").send({ identifier: u.username, password: "newpass1", recaptchaToken: "t" }).expect(200);
  });

  it("resets password with an emailed code", async () => {
    const u = await signUp();
    await request(app).post("/api/auth/reset-password/send-code").send({ email: u.email }).expect(200);
    const code = await latestCode(u.email);
    await request(app).post("/api/auth/reset-password/verify").send({ email: u.email, code: "000000", newPassword: "resetpw1" }).expect(400);
    await request(app).post("/api/auth/reset-password/verify").send({ email: u.email, code, newPassword: "resetpw1" }).expect(200);
    await request(app).post("/api/auth/login").send({ identifier: u.email, password: "resetpw1", recaptchaToken: "t" }).expect(200);
  });

  it("verifies a student email", async () => {
    const u = await signUp();
    await u.agent.post("/api/auth/student-verification/send-code").send({ email: "someone@gmail.com" }).expect(400);
    await u.agent.post("/api/auth/student-verification/send-code").send({ email: "s1@uwaterloo.ca" }).expect(200);
    const code = await latestCode("s1@uwaterloo.ca");
    await u.agent.post("/api/auth/student-verification/verify-code").send({ code }).expect(200);
    expect((await u.agent.get("/api/auth/me")).body.user.isStudentVerified).toBe(true);
  });

  it("rejects cross-purpose verification codes and revokes sessions on password reset", async () => {
    const u = await signUp();
    await request(app).post("/api/auth/reset-password/send-code").send({ email: u.email }).expect(200);
    const code = await latestCode(u.email);

    // A reset_password code cannot be reused on registration verification.
    await request(app).post("/api/auth/register/verify").send({ email: u.email, code }).expect(400);

    // Resetting password must invalidate existing sessions.
    await request(app).post("/api/auth/reset-password/verify").send({ email: u.email, code, newPassword: "resetpw2" }).expect(200);
    expect((await u.agent.get("/api/auth/me")).body.user).toBeNull();
  });

  it("deletes the account", async () => {
    const u = await signUp();
    await u.agent.delete("/api/auth/me").expect(200);
    await request(app).post("/api/auth/login").send({ identifier: u.username, password: u.password, recaptchaToken: "t" }).expect(401);
  });
});
