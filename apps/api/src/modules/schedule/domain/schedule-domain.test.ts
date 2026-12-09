import { describe, expect, it } from "vitest";
import { generateICS } from "./ics-generator";
import { parseQuestSchedule } from "./schedule-parser";

describe("schedule domain", () => {
  it("parses term and course blocks from Quest schedule text", () => {
    const sample = [
      "Fall 2026",
      "CS 240 - Data Structures and Data Management",
      "1234 001 LEC",
      "MW 10:00AM - 11:20AM",
      "MC 2065",
      "Jane Doe",
      "2026/09/09 - 2026/12/04",
    ].join("\n");

    const parsed = parseQuestSchedule(sample);
    expect(parsed.term).toBe("Fall 2026");
    expect(parsed.courses.length).toBe(1);
    expect(parsed.courses[0].courseCode).toBe("CS 240");
    expect(parsed.courses[0].type).toBe("LEC");
    expect(parsed.courses[0].startTime).toBe("10:00");
    expect(parsed.courses[0].endTime).toBe("11:20");
  });

  it("generates RFC 5545 VEVENTs and skips TBA/online courses without meeting times", () => {
    const ics = generateICS([
      {
        courseCode: "CS 240",
        type: "LEC",
        section: "001",
        days: ["MO", "WE"],
        startTime: "10:00",
        endTime: "11:20",
        room: "MC 2065",
        instructor: "Jane Doe",
        startDate: "2026-09-07",
        endDate: "2026-12-04",
        isOnline: false,
      },
      {
        courseCode: "ECON 101",
        type: "LEC",
        section: "081",
        days: [],
        startTime: "TBA",
        endTime: "TBA",
        room: "ONLN ONLINE",
        instructor: null,
        startDate: "2026-09-07",
        endDate: "2026-12-04",
        isOnline: true,
      },
    ]);

    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("SUMMARY:CS 240 (LEC 001)");
    expect(ics).toContain("RRULE:FREQ=WEEKLY;BYDAY=MO,WE;UNTIL=20261204T235959Z");
    expect(ics).not.toContain("ECON 101");
  });
});
