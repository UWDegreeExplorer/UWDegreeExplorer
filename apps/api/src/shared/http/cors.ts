import cors from "cors";

const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  "https://uwdegree.org",
  "https://admin.uwdegree.org",
];

export const corsMiddleware = cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin) || origin.endsWith(".uwdegree.org")) {
      callback(null, true);
    } else {
      callback(null, false);
    }
  },
  credentials: true,
});
