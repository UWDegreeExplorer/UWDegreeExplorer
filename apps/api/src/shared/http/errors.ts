/**
 * Thrown from a slice or middleware to end the request with a status and
 * `{ message }`. Every API error uses that one response shape.
 */
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export const badRequest = (message = "Bad Request") => new HttpError(400, message);
export const forbidden = (message = "Forbidden") => new HttpError(403, message);
export const notFound = (message = "Not Found") => new HttpError(404, message);
export const conflict = (message: string) => new HttpError(409, message);
