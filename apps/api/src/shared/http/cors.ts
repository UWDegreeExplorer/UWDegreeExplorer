import cors from "cors";

const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  "https://uwdegree.org",
  "https://admin.uwdegree.org",
];

export const corsMiddleware = cors({
  origin: (origin, callback) => {
    const isAllowedSubdomain =
      typeof origin === "string" &&
      origin.startsWith("https://") &&
      origin.endsWith(".uwdegree.org");
    if (!origin || allowedOrigins.includes(origin) || isAllowedSubdomain) {
      callback(null, true);
    } else {
      callback(null, false);
    }
  },
  credentials: true,
});
