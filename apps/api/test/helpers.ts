import request from "supertest";
import { sql } from "drizzle-orm";
import { db, usersTable, degreeRequirements, courses, emailVerificationsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import app from "../src/app";

export { app, db };

let counter = 0;

/** Wipes every table in the public schema (fast, keeps the schema). */
export async function resetDb() {
  const { rows } = await (db as any).execute(
    sql`SELECT tablename FROM pg_tables WHERE schemaname = 'public'`,
  );
  const names = rows.map((r: any) => `"${r.tablename}"`).join(", ");
  if (names) await (db as any).execute(sql.raw(`TRUNCATE ${names} RESTART IDENTITY CASCADE`));
}

export type TestUser = { agent: ReturnType<typeof request.agent>; id: number; username: string; email: string; password: string };

/** Registers a fresh user and returns a cookie-carrying agent logged in as them. */
export async function signUp(opts: { admin?: boolean; displayName?: string } = {}): Promise<TestUser> {
  counter += 1;
  const username = `user${counter}${Date.now() % 100000}`;
  const email = `${username}@example.com`;
  const password = "password123";
  const agent = request.agent(app);
  const res = await agent
    .post("/api/auth/register")
    .send({ username, displayName: opts.displayName ?? `User ${counter}`, email, password });
  if (res.status !== 200) throw new Error(`register failed: ${res.status} ${JSON.stringify(res.body)}`);
  if (opts.admin) {
    await db.update(usersTable).set({ isAdmin: true }).where(eq(usersTable.id, res.body.id));
  }
  return { agent, id: res.body.id, username, email, password };
}

export async function latestCode(email: string): Promise<string> {
  const [row] = await db.select().from(emailVerificationsTable).where(eq(emailVerificationsTable.email, email));
  return row!.code;
}

export async function seedDegree() {
  await db.insert(courses).values([
    { courseId: "000001", subjectCode: "CS", catalogNumber: "135", title: "Designing Functional Programs", units: "0.50" } as any,
    { courseId: "000002", subjectCode: "MATH", catalogNumber: "135", title: "Algebra", units: "0.50" } as any,
  ]);
  await db.insert(degreeRequirements).values({
    slug: "test-bcs",
    label: "Test BCS",
    checklistFile: "test.pdf",
    rules: [
      { id: "core", name: "Core CS", type: "exact", unitsRequired: 0.5, exactCourses: ["CS 135"] },
      { id: "math", name: "Math", type: "exact", unitsRequired: 1.0, exactCourses: ["MATH 135", "MATH 136"] },
    ],
  } as any);
}
