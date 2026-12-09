/**
 * forum — public API for other modules.
 * Other modules import from here only, never from forum's internals.
 */
export { removePost } from "./application/post-removal";
export { hideCommentThread } from "./application/comment-removal";
export { SECTION_LABELS, SECTION_ORDER } from "./domain/sections";
export { type ContentStatus } from "./domain/content-visibility";
export { ANONYMOUS } from "./domain/author-display";
export {
  findPost,
  findComment,
  findPostAuthorship,
  findCommentAuthorship,
  setPostStatus,
  type ContentAuthorship,
} from "./application/content-lookup";
