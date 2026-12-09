/**
 * Errors that use cases and domain rules may throw. They carry no HTTP
 * knowledge; shared/http/error-handler maps them to status codes.
 */

/** The thing the request refers to does not exist (404). */
export class NotFoundError extends Error {}

/** The request conflicts with a business rule (409). */
export class RuleViolationError extends Error {}
