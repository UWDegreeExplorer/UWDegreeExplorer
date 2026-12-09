import type { Request } from "express";
import type { z, ZodTypeAny } from "zod";
import { badRequest } from "./errors";

/** A positive integer route parameter, or a 400 with `message`. */
export function idParam(req: Request, name = "id", message = "Invalid ID"): number {
  const raw = req.params[name];
  const id = Number(raw);
  if (typeof raw !== "string" || !/^\d+$/.test(raw) || !Number.isSafeInteger(id) || id <= 0) {
    throw badRequest(message);
  }
  return id;
}

/** The request body parsed by `schema`, or a 400 with `message`. */
export function parseBody<S extends ZodTypeAny>(schema: S, req: Request, message = "Invalid request body"): z.output<S> {
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) throw badRequest(message);
  return parsed.data;
}

/** The query string parsed by `schema`, or a 400 with `message`. */
export function parseQuery<S extends ZodTypeAny>(schema: S, req: Request, message = "Invalid query parameters"): z.output<S> {
  const parsed = schema.safeParse(req.query);
  if (!parsed.success) throw badRequest(message);
  return parsed.data;
}
