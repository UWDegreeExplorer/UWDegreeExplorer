import { db } from "@workspace/db";
import type { DomainEventName, DomainEvents } from "./domain-events";

/** A database handle: either the pool-backed `db` or a transaction. */
export type DbExecutor = Pick<typeof db, "select" | "insert" | "update" | "delete" | "execute">;

export interface EventContext {
  /** Use this for writes so subscribers join the publisher's transaction. */
  db: DbExecutor;
}

type Handler<E extends DomainEventName> = (payload: DomainEvents[E], ctx: EventContext) => Promise<void> | void;

const handlers = new Map<DomainEventName, Handler<any>[]>();

export function subscribe<E extends DomainEventName>(event: E, handler: Handler<E>): void {
  const list = handlers.get(event) ?? [];
  list.push(handler);
  handlers.set(event, list);
}

/**
 * In-process, synchronous event dispatch. Handlers run sequentially and are
 * awaited, so when `ctx.db` is a transaction their writes commit or roll back
 * together with the publisher's.
 */
export async function publish<E extends DomainEventName>(
  event: E,
  payload: DomainEvents[E],
  ctx: EventContext = { db },
): Promise<void> {
  for (const handler of handlers.get(event) ?? []) {
    await handler(payload, ctx);
  }
}
