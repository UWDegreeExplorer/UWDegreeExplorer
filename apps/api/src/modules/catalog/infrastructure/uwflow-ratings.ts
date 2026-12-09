/**
 * Course and instructor ratings from UWFlow (external GraphQL API).
 * Ratings change slowly, so answers are cached for a few hours; a request
 * that fails or takes longer than a few seconds falls back to 80 for every
 * score and is retried on the next lookup.
 */
import { TtlCache } from "../../../shared/infrastructure/ttl-cache";

const UWFLOW_URL = "https://uwflow.com/graphql";
const TIMEOUT_MS = 3000;
const FALLBACK = 80;

type Rating = Record<string, number | null> | null;
const ratingCache = new TtlCache<Rating>(6 * 60 * 60 * 1000);

/** The first matching rating, or null when UWFlow has none. Throws on network errors and timeouts. */
async function queryRating(operationName: string, query: string, variables: Record<string, string>): Promise<Rating> {
  const res = await fetch(UWFLOW_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", "User-Agent": "Mozilla/5.0" },
    body: JSON.stringify({ operationName, variables, query }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`UWFlow answered ${res.status}`);
  const data = (await res.json()) as any;
  const rows = data?.data?.course ?? data?.data?.prof;
  return rows?.[0]?.rating ?? null;
}

async function cachedRating(key: string, load: () => Promise<Rating>): Promise<Rating> {
  try {
    return await ratingCache.getOrLoad(key, load);
  } catch {
    return null;
  }
}

/** UWFlow stores 0–1; the app shows percentages. */
const percent = (value: number | null | undefined) => (typeof value === "number" ? value * 100 : FALLBACK);
const average = (values: number[]) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : FALLBACK);

const COURSE_QUERY = `
  query getCourse($code: String) {
    course(where: {code: {_eq: $code}}) { rating { liked easy useful } }
  }
`;

export async function fetchUWFlowRatings(subjectCode: string, catalogNumber: string) {
  const code = `${subjectCode}${catalogNumber}`.toLowerCase().replace(/\s+/g, "");
  const r = await cachedRating(`course:${code}`, () => queryRating("getCourse", COURSE_QUERY, { code }));
  return { liked: percent(r?.liked), easy: percent(r?.easy), useful: percent(r?.useful) };
}

const PROF_QUERY = `
  query getProf($name_query: String) {
    prof(where: {name: {_ilike: $name_query}}) { rating { liked clear engaging } }
  }
`;

/** "Last, First" or "First Last" → an ILIKE pattern for UWFlow's "First Last" names. */
function profNamePattern(name: string): string {
  let firstName: string;
  let lastName: string;
  if (name.includes(",")) {
    const parts = name.split(",").map((p) => p.trim());
    lastName = parts[0] || "";
    firstName = parts[1] || "";
  } else {
    const parts = name.split(/\s+/);
    firstName = parts[0] || "";
    lastName = parts[parts.length - 1] || "";
  }
  return firstName && lastName ? `%${firstName}%${lastName}%` : `%${lastName || firstName}%`;
}

/** Averages the ratings of every instructor listed (comma-separated). */
export async function fetchUWFlowProfRatings(instructorName: string) {
  if (!instructorName || instructorName.includes("To be Announced") || instructorName.includes("TBA")) {
    return { liked: FALLBACK, clear: FALLBACK, engaging: FALLBACK };
  }
  const names = instructorName.split(",").map((n) => n.trim()).filter(Boolean);
  const ratings = await Promise.all(
    names.map((name) => {
      const pattern = profNamePattern(name);
      return cachedRating(`prof:${pattern.toLowerCase()}`, () =>
        queryRating("getProf", PROF_QUERY, { name_query: pattern }),
      );
    }),
  );
  return {
    liked: average(ratings.map((r) => percent(r?.liked))),
    clear: average(ratings.map((r) => percent(r?.clear))),
    engaging: average(ratings.map((r) => percent(r?.engaging))),
  };
}
