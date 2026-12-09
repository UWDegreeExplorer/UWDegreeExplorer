/**
 * Query-side models for the admin console (CQRS read side).
 * Shapes match lib/api-spec/admin-openapi.yaml.
 */
import { db, usersTable, postsTable, commentsTable, reportsTable, likesTable, bookmarksTable } from "@workspace/db";
import { and, count, desc, asc, eq, ilike, inArray, or, sql, type SQL } from "drizzle-orm";
import { SECTION_LABELS, SECTION_ORDER } from "../../forum/domain/sections";
import { displayStatus, roleOf } from "../domain/moderation-policy";

type UserRow = typeof usersTable.$inferSelect;
const iso = (d: Date | null | undefined) => (d ? d.toISOString() : null);

function authorSummary(u: UserRow | null) {
  if (!u) return { id: 0, name: "Deleted User", handle: "deleted", avatarUrl: null, status: "active" };
  return { id: u.id, name: u.displayName, handle: u.username, avatarUrl: u.avatarUrl, status: u.status };
}

/** Open (pending) report counts per target id. */
async function openReportCounts(targetType: "post" | "comment", ids: number[]): Promise<Map<number, number>> {
  if (ids.length === 0) return new Map();
  const rows = await db
    .select({ id: reportsTable.targetId, value: count() })
    .from(reportsTable)
    .where(and(eq(reportsTable.targetType, targetType), eq(reportsTable.status, "pending"), inArray(reportsTable.targetId, ids)))
    .groupBy(reportsTable.targetId);
  return new Map(rows.map((r) => [r.id, Number(r.value)]));
}

async function countBy(column: any, table: any, ids: number[], extra?: SQL): Promise<Map<number, number>> {
  if (ids.length === 0) return new Map();
  const rows = await db
    .select({ id: column, value: count() })
    .from(table)
    .where(extra ? and(inArray(column, ids), extra) : inArray(column, ids))
    .groupBy(column);
  return new Map(rows.map((r: any) => [Number(r.id), Number(r.value)]));
}

// ---------------------------------------------------------------- posts

const flaggedPostIds = sql`(SELECT target_id FROM ${reportsTable} WHERE target_type = 'post' AND status = 'pending')`;

export async function serializePosts(rows: Array<{ post: typeof postsTable.$inferSelect; author: UserRow | null }>) {
  const ids = rows.map((r) => r.post.id);
  const [comments, likes, bookmarks, flags] = await Promise.all([
    countBy(commentsTable.postId, commentsTable, ids, eq(commentsTable.status, "visible")),
    countBy(likesTable.postId, likesTable, ids),
    countBy(bookmarksTable.postId, bookmarksTable, ids),
    openReportCounts("post", ids),
  ]);
  return rows.map(({ post, author }) => ({
    id: post.id,
    title: post.title,
    content: post.body,
    section: post.section,
    sectionLabel: SECTION_LABELS[post.section] ?? post.section,
    author: authorSummary(author),
    anonymous: post.isAnonymous,
    status: displayStatus(post.status, flags.get(post.id) ?? 0),
    likeCount: likes.get(post.id) ?? 0,
    commentCount: comments.get(post.id) ?? 0,
    bookmarkCount: bookmarks.get(post.id) ?? 0,
    flagCount: flags.get(post.id) ?? 0,
    createdAt: post.createdAt.toISOString(),
  }));
}

export interface PostQuery {
  search?: string;
  section?: string;
  status?: "all" | "visible" | "hidden" | "flagged";
  sort?: "newest" | "oldest" | "most_commented" | "most_liked" | "most_reported";
  limit?: number;
  offset?: number;
}

export async function listPosts(q: PostQuery) {
  const filters: SQL[] = [];
  if (q.search?.trim()) {
    const term = `%${q.search.trim()}%`;
    filters.push(or(ilike(postsTable.title, term), ilike(postsTable.body, term))!);
  }
  if (q.section) filters.push(eq(postsTable.section, q.section));
  if (q.status === "hidden") filters.push(eq(postsTable.status, "hidden"));
  if (q.status === "visible") filters.push(and(eq(postsTable.status, "visible"), sql`${postsTable.id} NOT IN ${flaggedPostIds}`)!);
  if (q.status === "flagged") filters.push(and(eq(postsTable.status, "visible"), sql`${postsTable.id} IN ${flaggedPostIds}`)!);
  const where = filters.length ? and(...filters) : undefined;

  const order = {
    oldest: asc(postsTable.createdAt),
    most_commented: desc(sql`(SELECT COUNT(*) FROM ${commentsTable} WHERE post_id = ${postsTable.id} AND status = 'visible')`),
    most_liked: desc(sql`(SELECT COUNT(*) FROM ${likesTable} WHERE post_id = ${postsTable.id})`),
    most_reported: desc(sql`(SELECT COUNT(*) FROM ${reportsTable} WHERE target_type = 'post' AND target_id = ${postsTable.id} AND status = 'pending')`),
    newest: desc(postsTable.createdAt),
  }[q.sort ?? "newest"];

  const rows = await db
    .select({ post: postsTable, author: usersTable })
    .from(postsTable)
    .leftJoin(usersTable, eq(usersTable.id, postsTable.authorId))
    .where(where)
    .orderBy(order, desc(postsTable.id))
    .limit(q.limit ?? 50)
    .offset(q.offset ?? 0);
  const [{ value: total }] = await db.select({ value: count() }).from(postsTable).where(where);
  return { items: await serializePosts(rows), total: Number(total) };
}

export async function getPost(id: number) {
  const [row] = await db
    .select({ post: postsTable, author: usersTable })
    .from(postsTable)
    .leftJoin(usersTable, eq(usersTable.id, postsTable.authorId))
    .where(eq(postsTable.id, id));
  if (!row) return null;
  const [post] = await serializePosts([row]);
  const comments = await listComments({ postId: id, status: "all", limit: 500 });
  return { post: post!, comments: comments.items };
}

// ---------------------------------------------------------------- comments

const flaggedCommentIds = sql`(SELECT target_id FROM ${reportsTable} WHERE target_type = 'comment' AND status = 'pending')`;

export interface CommentQuery {
  search?: string;
  postId?: number;
  status?: "all" | "visible" | "hidden" | "flagged";
  limit?: number;
  offset?: number;
}

export async function listComments(q: CommentQuery) {
  const filters: SQL[] = [];
  if (q.search?.trim()) filters.push(ilike(commentsTable.body, `%${q.search.trim()}%`));
  if (q.postId) filters.push(eq(commentsTable.postId, q.postId));
  if (q.status === "hidden") filters.push(eq(commentsTable.status, "hidden"));
  if (q.status === "visible") filters.push(and(eq(commentsTable.status, "visible"), sql`${commentsTable.id} NOT IN ${flaggedCommentIds}`)!);
  if (q.status === "flagged") filters.push(and(eq(commentsTable.status, "visible"), sql`${commentsTable.id} IN ${flaggedCommentIds}`)!);
  const where = filters.length ? and(...filters) : undefined;

  const rows = await db
    .select({ comment: commentsTable, author: usersTable, post: { title: postsTable.title, section: postsTable.section } })
    .from(commentsTable)
    .innerJoin(postsTable, eq(postsTable.id, commentsTable.postId))
    .leftJoin(usersTable, eq(usersTable.id, commentsTable.authorId))
    .where(where)
    .orderBy(q.postId ? asc(commentsTable.createdAt) : desc(commentsTable.createdAt))
    .limit(q.limit ?? 50)
    .offset(q.offset ?? 0);
  const [{ value: total }] = await db.select({ value: count() }).from(commentsTable).where(where);
  const flags = await openReportCounts("comment", rows.map((r) => r.comment.id));

  return {
    items: rows.map(({ comment, author, post }) => ({
      id: comment.id,
      postId: comment.postId,
      postTitle: post.title,
      section: post.section,
      content: comment.body,
      author: authorSummary(author),
      anonymous: comment.isAnonymous,
      status: displayStatus(comment.status, flags.get(comment.id) ?? 0),
      flagCount: flags.get(comment.id) ?? 0,
      createdAt: comment.createdAt.toISOString(),
    })),
    total: Number(total),
  };
}

// ---------------------------------------------------------------- users

async function serializeUsers(users: UserRow[]) {
  const ids = users.map((u) => u.id);
  const [posts, comments, flags] = await Promise.all([
    countBy(postsTable.authorId, postsTable, ids),
    countBy(commentsTable.authorId, commentsTable, ids),
    ids.length
      ? db
          .select({ id: sql<number>`COALESCE(p.author_id, c.author_id)`, value: count() })
          .from(reportsTable)
          .leftJoin(sql`${postsTable} p`, sql`${reportsTable.targetType} = 'post' AND p.id = ${reportsTable.targetId}`)
          .leftJoin(sql`${commentsTable} c`, sql`${reportsTable.targetType} = 'comment' AND c.id = ${reportsTable.targetId}`)
          .where(sql`COALESCE(p.author_id, c.author_id) IN ${sql.raw(`(${ids.join(",")})`)}`)
          .groupBy(sql`COALESCE(p.author_id, c.author_id)`)
          .then((rows) => new Map(rows.map((r) => [Number(r.id), Number(r.value)])))
      : new Map<number, number>(),
  ]);
  return users.map((u) => ({
    id: u.id,
    name: u.displayName,
    handle: u.username,
    email: u.email,
    avatarUrl: u.avatarUrl,
    role: roleOf(u),
    status: u.status,
    joinedAt: u.createdAt.toISOString(),
    lastSeenAt: null as string | null,
    postCount: posts.get(u.id) ?? 0,
    commentCount: comments.get(u.id) ?? 0,
    flagCount: flags.get(u.id) ?? 0,
    blockedReason: u.blockedReason,
  }));
}

export async function serializeUser(u: UserRow) {
  return (await serializeUsers([u]))[0]!;
}

export interface UserQuery {
  search?: string;
  status?: "all" | "active" | "blocked";
  role?: "all" | "admin" | "moderator" | "member";
  limit?: number;
  offset?: number;
}

export async function listUsers(q: UserQuery) {
  const filters: SQL[] = [];
  if (q.search?.trim()) {
    const term = `%${q.search.trim()}%`;
    filters.push(or(ilike(usersTable.username, term), ilike(usersTable.displayName, term), ilike(usersTable.email, term))!);
  }
  if (q.status && q.status !== "all") filters.push(eq(usersTable.status, q.status));
  if (q.role === "admin") filters.push(eq(usersTable.isAdmin, true));
  if (q.role === "member") filters.push(eq(usersTable.isAdmin, false));
  if (q.role === "moderator") filters.push(sql`false`);
  const where = filters.length ? and(...filters) : undefined;

  const users = await db.select().from(usersTable).where(where).orderBy(desc(usersTable.createdAt)).limit(q.limit ?? 50).offset(q.offset ?? 0);
  const [{ value: total }] = await db.select({ value: count() }).from(usersTable).where(where);
  return { items: await serializeUsers(users), total: Number(total) };
}

export async function getUserDetail(id: number) {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, id));
  if (!user) return null;
  const postRows = await db
    .select({ post: postsTable, author: usersTable })
    .from(postsTable)
    .leftJoin(usersTable, eq(usersTable.id, postsTable.authorId))
    .where(eq(postsTable.authorId, id))
    .orderBy(desc(postsTable.createdAt))
    .limit(10);
  const commentIds = await db
    .select({ id: commentsTable.id })
    .from(commentsTable)
    .where(eq(commentsTable.authorId, id))
    .orderBy(desc(commentsTable.createdAt))
    .limit(10);
  const comments = commentIds.length
    ? (await listComments({ status: "all", limit: 500 })).items.filter((c) => commentIds.some((x) => x.id === c.id))
    : [];
  return { user: await serializeUser(user), recentPosts: await serializePosts(postRows), recentComments: comments };
}

// ---------------------------------------------------------------- reports

export async function listReports() {
  return db
    .select({
      id: reportsTable.id,
      targetType: reportsTable.targetType,
      targetId: reportsTable.targetId,
      reason: reportsTable.reason,
      details: reportsTable.details,
      status: reportsTable.status,
      createdAt: reportsTable.createdAt,
      reporter: { username: usersTable.username, displayName: usersTable.displayName },
      post: { id: postsTable.id, title: postsTable.title },
      comment: { id: commentsTable.id, body: commentsTable.body },
    })
    .from(reportsTable)
    .innerJoin(usersTable, eq(usersTable.id, reportsTable.reporterId))
    .leftJoin(postsTable, sql`${reportsTable.targetType} = 'post' AND ${postsTable.id} = ${reportsTable.targetId}`)
    .leftJoin(commentsTable, sql`${reportsTable.targetType} = 'comment' AND ${commentsTable.id} = ${reportsTable.targetId}`)
    .orderBy(desc(reportsTable.createdAt));
}

// ---------------------------------------------------------------- dashboard

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

export async function statsOverview() {
  const today = startOfToday();
  const one = async (q: Promise<Array<{ value: number }>>) => Number((await q)[0]?.value ?? 0);
  const [totalUsers, blockedUsers, newUsersToday, totalPosts, postsToday, hiddenPosts, flaggedPosts, totalComments, commentsToday, flaggedComments, openReports] =
    await Promise.all([
      one(db.select({ value: count() }).from(usersTable)),
      one(db.select({ value: count() }).from(usersTable).where(eq(usersTable.status, "blocked"))),
      one(db.select({ value: count() }).from(usersTable).where(sql`${usersTable.createdAt} >= ${today}`)),
      one(db.select({ value: count() }).from(postsTable)),
      one(db.select({ value: count() }).from(postsTable).where(sql`${postsTable.createdAt} >= ${today}`)),
      one(db.select({ value: count() }).from(postsTable).where(eq(postsTable.status, "hidden"))),
      one(db.select({ value: count() }).from(postsTable).where(and(eq(postsTable.status, "visible"), sql`${postsTable.id} IN ${flaggedPostIds}`))),
      one(db.select({ value: count() }).from(commentsTable)),
      one(db.select({ value: count() }).from(commentsTable).where(sql`${commentsTable.createdAt} >= ${today}`)),
      one(db.select({ value: count() }).from(commentsTable).where(and(eq(commentsTable.status, "visible"), sql`${commentsTable.id} IN ${flaggedCommentIds}`))),
      one(db.select({ value: count() }).from(reportsTable).where(eq(reportsTable.status, "pending"))),
    ]);
  return {
    totalUsers,
    activeUsers: totalUsers - blockedUsers,
    blockedUsers,
    newUsersToday,
    totalPosts,
    postsToday,
    hiddenPosts,
    flaggedPosts,
    totalComments,
    commentsToday,
    flaggedComments,
    openReports,
  };
}

export async function sectionStats() {
  const today = startOfToday();
  const rows = await db
    .select({
      section: postsTable.section,
      postCount: count(),
      commentCount: sql<number>`COALESCE(SUM((SELECT COUNT(*) FROM ${commentsTable} WHERE post_id = ${postsTable.id})), 0)`,
      activeToday: sql<number>`COUNT(*) FILTER (WHERE ${postsTable.lastActivityAt} >= ${today})`,
    })
    .from(postsTable)
    .groupBy(postsTable.section);
  const by = new Map(rows.map((r) => [r.section, r]));
  return SECTION_ORDER.map((section) => ({
    section,
    label: SECTION_LABELS[section]!,
    postCount: Number(by.get(section)?.postCount ?? 0),
    commentCount: Number(by.get(section)?.commentCount ?? 0),
    activeToday: Number(by.get(section)?.activeToday ?? 0),
  }));
}

export async function listSections() {
  return (await sectionStats()).map((s) => ({ slug: s.section, label: s.label, postCount: s.postCount }));
}

/** Posts, comments and sign-ups per day for the last `days` days (oldest first). */
export async function dailyStats(days = 14) {
  const series = async (table: any, column: any) => {
    const rows = await db
      .select({ day: sql<string>`to_char(date_trunc('day', ${column}), 'YYYY-MM-DD')`, value: count() })
      .from(table)
      .where(sql`${column} >= now() - make_interval(days => ${days})`)
      .groupBy(sql`1`);
    return new Map(rows.map((r) => [r.day, Number(r.value)]));
  };
  const [posts, comments, signups] = await Promise.all([
    series(postsTable, postsTable.createdAt),
    series(commentsTable, commentsTable.createdAt),
    series(usersTable, usersTable.createdAt),
  ]);
  const out = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86_400_000).toISOString().slice(0, 10);
    out.push({ date: d, posts: posts.get(d) ?? 0, comments: comments.get(d) ?? 0, signups: signups.get(d) ?? 0 });
  }
  return out;
}

/** Recent sign-ups, posts and comments, newest first. */
export async function recentActivity(limit = 20) {
  const [users, posts, comments] = await Promise.all([
    db.select().from(usersTable).orderBy(desc(usersTable.createdAt)).limit(limit),
    db.select({ post: postsTable, author: usersTable }).from(postsTable).leftJoin(usersTable, eq(usersTable.id, postsTable.authorId)).orderBy(desc(postsTable.createdAt)).limit(limit),
    db
      .select({ comment: commentsTable, author: usersTable, section: postsTable.section })
      .from(commentsTable)
      .innerJoin(postsTable, eq(postsTable.id, commentsTable.postId))
      .leftJoin(usersTable, eq(usersTable.id, commentsTable.authorId))
      .orderBy(desc(commentsTable.createdAt))
      .limit(limit),
  ]);
  const name = (anon: boolean, u: UserRow | null) => (anon ? "Anonymous" : (u?.displayName ?? "Deleted User"));
  const events = [
    ...users.map((u) => ({ type: "user_signup", actorName: u.displayName, actorAvatar: u.avatarUrl, message: `${u.displayName} joined`, section: null, targetId: u.id, createdAt: u.createdAt })),
    ...posts.map(({ post, author }) => ({ type: "post_created", actorName: name(post.isAnonymous, author), actorAvatar: post.isAnonymous ? null : (author?.avatarUrl ?? null), message: `posted "${post.title}"`, section: post.section, targetId: post.id, createdAt: post.createdAt })),
    ...comments.map(({ comment, author, section }) => ({ type: "comment_created", actorName: name(comment.isAnonymous, author), actorAvatar: comment.isAnonymous ? null : (author?.avatarUrl ?? null), message: "commented on a post", section, targetId: comment.postId, createdAt: comment.createdAt })),
  ]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, limit);
  return events.map((e, i) => ({ id: i + 1, ...e, createdAt: e.createdAt.toISOString() }));
}

export { iso };
