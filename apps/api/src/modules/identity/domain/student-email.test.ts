import { describe, expect, it } from "vitest";
import { isUWaterlooEmail } from "./student-email";

describe("isUWaterlooEmail", () => {
  it("accepts @uwaterloo.ca and @edu.uwaterloo.ca case-insensitively", () => {
    expect(isUWaterlooEmail("student@uwaterloo.ca")).toBe(true);
    expect(isUWaterlooEmail("Student@EDU.UWATERLOO.CA")).toBe(true);
  });

  it("rejects non-UWaterloo domains", () => {
    expect(isUWaterlooEmail("student@gmail.com")).toBe(false);
    expect(isUWaterlooEmail("student@fakeuwaterloo.ca")).toBe(false);
  });
});
