/**
 * Starts a throw-away local PostgreSQL cluster for integration tests and
 * pushes the Drizzle schema into it. Tests never touch a remote database.
 */
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const PORT = Number(process.env.TEST_PG_PORT ?? 54329);
const DB_NAME = "uwde_test";

function bin(name: string): string {
  const candidates = [
    process.env.PG_BIN && path.join(process.env.PG_BIN, name),
    `/opt/homebrew/opt/postgresql@16/bin/${name}`,
    `/opt/homebrew/bin/${name}`,
    `/usr/local/bin/${name}`,
    `/usr/lib/postgresql/16/bin/${name}`,
  ].filter(Boolean) as string[];
  return candidates.find((c) => fs.existsSync(c)) ?? name;
}

export default async function setup() {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "uwde-pg-"));
  execFileSync(bin("initdb"), ["-D", dataDir, "-U", "postgres", "--auth=trust", "-E", "UTF8", "--locale=C"], { stdio: "ignore", env: { ...process.env, LANG: "C", LC_ALL: "C" } });
  execFileSync(bin("pg_ctl"), ["-D", dataDir, "-o", `-p ${PORT} -k ${dataDir}`, "-l", path.join(dataDir, "log"), "-w", "start"], { stdio: "ignore", env: { ...process.env, LANG: "C", LC_ALL: "C" } });
  execFileSync(bin("createdb"), ["-h", "127.0.0.1", "-p", String(PORT), "-U", "postgres", DB_NAME], { stdio: "ignore" });

  const url = `postgresql://postgres@127.0.0.1:${PORT}/${DB_NAME}`;
  const dbPkg = path.resolve(__dirname, "../../../packages/db");
  const push = spawnSync("pnpm", ["exec", "drizzle-kit", "push", "--force", "--config", "./drizzle.config.ts"], {
    cwd: dbPkg,
    env: { ...process.env, DATABASE_URL: url },
    encoding: "utf8",
  });
  if (push.status !== 0) {
    throw new Error(`drizzle-kit push failed:\n${push.stdout}\n${push.stderr}`);
  }
  process.env.TEST_DATABASE_URL = url;

  return () => {
    spawnSync(bin("pg_ctl"), ["-D", dataDir, "-m", "immediate", "stop"], { stdio: "ignore" });
    fs.rmSync(dataDir, { recursive: true, force: true });
  };
}
