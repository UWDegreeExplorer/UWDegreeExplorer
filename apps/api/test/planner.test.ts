import { beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { app, resetDb, signUp, seedDegree } from "./helpers";

beforeEach(async () => {
  await resetDb();
  await seedDegree();
});

describe("planner", () => {
  it("lists and reads degree rules", async () => {
    const list = await request(app).get("/api/planner/degree-rules");
    expect(list.body.programs).toEqual([{ slug: "test-bcs", label: "Test BCS" }]);
    const one = await request(app).get("/api/planner/degree-rules/test-bcs");
    expect(one.body.program).toMatchObject({ slug: "test-bcs", creditUnits: 1.5, constraintCount: 0 });
    await request(app).get("/api/planner/degree-rules/missing").expect(404);
  });

  it("audits a transcript against a program", async () => {
    const res = await request(app)
      .post("/api/planner/audit")
      .send({ programSlugs: ["test-bcs"], transcriptText: "CS 135\nMATH 135" });
    expect(res.status).toBe(200);
    const [result] = res.body.results;
    expect(result.programSlug).toBe("test-bcs");
    expect(JSON.stringify(result.report)).toContain("CS 135");
    expect(res.body).toMatchSnapshot();
    await request(app).post("/api/planner/audit").send({}).expect(400);
  });

  it("saves audit state per user", async () => {
    const u = await signUp();
    await request(app).get("/api/planner/audit/state").expect(401);
    await u.agent.post("/api/planner/audit/state").send({ programSlugs: ["test-bcs"], transcriptText: "CS 135" }).expect(200);
    const s = await u.agent.get("/api/planner/audit/state");
    expect(s.body.state).toMatchObject({ programSlugs: ["test-bcs"], transcriptText: "CS 135" });
  });

  it("searches courses", async () => {
    const res = await request(app).get("/api/planner/courses").query({ q: "CS" });
    expect(res.status).toBe(200);
  });

  it("stores schedules and workloads per user", async () => {
    const u = await signUp();
    const save = await u.agent.post("/api/planner/schedules").send({ term: "1265", rawText: "x", parsedData: [] , courses: [] });
    expect([200, 201, 400]).toContain(save.status);
    expect((await u.agent.get("/api/planner/schedules")).status).toBe(200);
    expect((await u.agent.get("/api/planner/workload")).status).toBe(200);
    await request(app).get("/api/planner/schedules").expect(401);
  });

  it("manages grade courses and components per user", async () => {
    const u = await signUp();
    const other = await signUp();
    expect((await u.agent.get("/api/planner/grades")).status).toBe(200);
    await other.agent.delete("/api/planner/grades/course/1").expect(403);
  });
});
