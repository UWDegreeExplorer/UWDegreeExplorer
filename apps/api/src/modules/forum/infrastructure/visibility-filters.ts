import { postsTable, commentsTable } from "@workspace/db";
import { sql } from "drizzle-orm";

/** SQL filter for posts that members may see in lists. */
export const visiblePosts = () => sql`${postsTable.status} != 'hidden'`;

/** SQL filter for comments that members may see. */
export const visibleComments = () => sql`${commentsTable.status} != 'hidden'`;
