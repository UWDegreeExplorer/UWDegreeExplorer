/**
 * Features under src/features mirror the API modules. A feature may use
 * another feature only through its index.ts (`@/features/<name>`), never
 * through a deep path. Run: pnpm --filter @workspace/web check:boundaries
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src");
const features = path.join(root, "features");

function files(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? files(p) : /\.(ts|tsx)$/.test(e.name) ? [p] : [];
  });
}

const featureOf = (p) => (p.startsWith(features + path.sep) ? p.slice(features.length + 1).split(path.sep)[0] : null);

const violations = [];
for (const file of files(root)) {
  const from = featureOf(file);
  const src = fs.readFileSync(file, "utf8");
  for (const [, spec] of src.matchAll(/from\s+["']([^"']+)["']/g)) {
    let target;
    if (spec.startsWith("@/")) target = path.join(root, spec.slice(2));
    else if (spec.startsWith(".")) target = path.resolve(path.dirname(file), spec);
    else continue;
    const to = featureOf(target);
    if (!to || to === from) continue;
    if (target !== path.join(features, to)) violations.push(`${path.relative(root, file)} -> ${spec}`);
  }
}

if (violations.length) {
  console.error("Cross-feature imports must go through the feature's index.ts:\n  " + violations.join("\n  "));
  process.exit(1);
}
console.log("feature boundaries ok");
