/**
 * Module boundary rules for the modular monolith. These read import
 * statements only; no database is needed.
 *
 * 1. A module imports another module only through its `public.ts`.
 * 2. `shared/` never imports a module.
 * 3. A vertical slice never imports another slice (files starting with `_`
 *    are shared helpers for the slices next to them).
 * 4. `domain/` stays pure: no database, ORM, HTTP, or infrastructure imports.
 */
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const SRC = path.resolve(__dirname, "../src");
const MODULES = path.join(SRC, "modules");

function tsFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return tsFiles(p);
    return /\.ts$/.test(e.name) && !e.name.endsWith(".test.ts") ? [p] : [];
  });
}

function allImportSpecifiers(file: string): string[] {
  const src = fs.readFileSync(file, "utf8");
  const specs = [...src.matchAll(/(?:import|export)[^"']*?from\s+["']([^"']+)["']|import\s+["']([^"']+)["']/g)];
  return specs.map((m) => m[1] ?? m[2]!);
}

function relativeImports(file: string): string[] {
  return allImportSpecifiers(file)
    .filter((s) => s.startsWith("."))
    .map((s) => path.resolve(path.dirname(file), s));
}

const moduleOf = (p: string) => (p.startsWith(MODULES + path.sep) ? p.slice(MODULES.length + 1).split(path.sep)[0]! : null);
const rel = (p: string) => path.relative(SRC, p);

describe("module boundaries", () => {
  const files = tsFiles(SRC);

  it("modules depend on each other only through public.ts", () => {
    const violations = files.flatMap((file) => {
      const from = moduleOf(file);
      // modules/index.ts is the composition root and mounts every module.
      if (!from || file === path.join(MODULES, "index.ts")) return [];
      return relativeImports(file)
        .filter((target) => {
          const to = moduleOf(target);
          return to && to !== from && target !== path.join(MODULES, to, "public");
        })
        .map((target) => `${rel(file)} -> ${rel(target)}`);
    });
    expect(violations).toEqual([]);
  });

  it("shared/ does not depend on modules or module tables", () => {
    const sharedFiles = files.filter((f) => f.startsWith(path.join(SRC, "shared") + path.sep));
    const modViolations = sharedFiles.flatMap((file) =>
      relativeImports(file).filter((t) => moduleOf(t)).map((t) => `${rel(file)} -> ${rel(t)}`),
    );
    const tableViolations = sharedFiles.flatMap((file) => {
      const src = fs.readFileSync(file, "utf8");
      const matches = [...src.matchAll(/import\s+\{([^}]+)\}\s+from\s+["']@workspace\/db(?:\/schema)?["']/g)];
      return matches
        .flatMap((m) => m[1].split(",").map((s) => s.trim()))
        .filter((sym) => /Table$/.test(sym))
        .map((sym) => `${rel(file)} -> @workspace/db:${sym}`);
    });
    expect([...modViolations, ...tableViolations]).toEqual([]);
  });

  it("slices do not import other slices", () => {
    const isSlice = (p: string) => p.split(path.sep).includes("features") && !path.basename(p).startsWith("_");
    const violations = files
      .filter(isSlice)
      .flatMap((file) =>
        relativeImports(file)
          .filter((t) => isSlice(t) && t.split(path.sep).includes("features"))
          .map((t) => `${rel(file)} -> ${rel(t)}`),
      );
    expect(violations).toEqual([]);
  });

  it("domain/ does not depend on database, HTTP, or infrastructure", () => {
    const isDomain = (p: string) => p.startsWith(MODULES + path.sep) && p.split(path.sep).includes("domain");
    const forbiddenPackages = [/^@workspace\/db(?:\/|$)/, /^drizzle-orm(?:\/|$)/, /^express(?:\/|$)/];
    const forbiddenSegments = new Set(["infrastructure", "application", "features", "http", "events"]);
    const violations = files.filter(isDomain).flatMap((file) => {
      const pkgViolations = allImportSpecifiers(file)
        .filter((spec) => forbiddenPackages.some((re) => re.test(spec)))
        .map((spec) => `${rel(file)} -> ${spec}`);
      const relViolations = relativeImports(file)
        .filter((target) => {
          const parts = path.relative(SRC, target).split(path.sep);
          return parts.some((seg) => forbiddenSegments.has(seg));
        })
        .map((target) => `${rel(file)} -> ${rel(target)}`);
      return [...pkgViolations, ...relViolations];
    });
    expect(violations).toEqual([]);
  });
});
