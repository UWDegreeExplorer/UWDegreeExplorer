import { describe, expect, it } from "vitest";
import { ANONYMOUS, authorNameSnapshot, listedAuthorName } from "./author-display";
import { canRemoveContent, canViewPost } from "./content-visibility";
import { isForumSection } from "./sections";

describe("forum domain", () => {
  it("handles anonymous and named author snapshots", () => {
    expect(authorNameSnapshot(true, "Alice")).toBe(ANONYMOUS);
    expect(authorNameSnapshot(false, "Alice")).toBe("Alice");
    expect(authorNameSnapshot(false, null)).toBe("Unknown User");

    expect(listedAuthorName({ isAnonymous: true, authorName: "Alice", authorNameSnapshot: "Alice" })).toBe(ANONYMOUS);
    expect(listedAuthorName({ isAnonymous: false, authorName: "Alice", authorNameSnapshot: "Old" })).toBe("Alice");
    expect(listedAuthorName({ isAnonymous: false, authorName: null, authorNameSnapshot: "Old" })).toBe("Old");
  });

  it("enforces post visibility and content removal rules", () => {
    const hiddenPost = { status: "hidden", authorId: 10 };
    expect(canViewPost(hiddenPost, { id: 10, isAdmin: false })).toBe(true);
    expect(canViewPost(hiddenPost, { id: 99, isAdmin: true })).toBe(true);
    expect(canViewPost(hiddenPost, { id: 99, isAdmin: false })).toBe(false);
    expect(canViewPost({ status: "visible", authorId: 10 }, { id: null, isAdmin: false })).toBe(true);

    expect(canRemoveContent({ authorId: 10 }, { id: 10, isAdmin: false })).toBe(true);
    expect(canRemoveContent({ authorId: 10 }, { id: 99, isAdmin: true })).toBe(true);
    expect(canRemoveContent({ authorId: 10 }, { id: 99, isAdmin: false })).toBe(false);
  });

  it("validates forum sections", () => {
    expect(isForumSection("academic")).toBe(true);
    expect(isForumSection("nonexistent-section")).toBe(false);
  });
});
