import cors from "cors";

const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  "https://uwdegree.org",
  "https://admin.uwdegree.org",
];

/** Origins whose pages may call the API with the user's cookie. */
export function isAllowedOrigin(origin: string): boolean {
  return allowedOrigins.includes(origin) || (origin.startsWith("https://") && origin.endsWith(".uwdegree.org"));
}

export const corsMiddleware = cors({
  origin: (origin, callback) => callback(null, !origin || isAllowedOrigin(origin)),
  credentials: true,
});
