import { describe, expect, it } from "vitest";
import { CreatePostBody } from "@workspace/api-zod";
import { SECTION_KEYS } from "./sections";

describe("forum sections", () => {
  it("match the Section enum in the OpenAPI spec", () => {
    expect([...CreatePostBody.shape.section.options].sort()).toEqual([...SECTION_KEYS].sort());
  });
});
