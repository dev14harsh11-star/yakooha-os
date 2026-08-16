import { describe, it, expect } from "vitest";
import {
  inr,
  dueLabel,
  parseISTDateTime,
  istDateStr,
  monthKeyIST,
  monthLabel,
  initials,
  startOfTodayIST,
} from "@/lib/format";

// A fixed instant: 16 Aug 2026, 11:00 IST
const NOW = new Date("2026-08-16T11:00:00+05:30");

describe("inr", () => {
  it("formats Indian grouping without paise by default", () => {
    expect(inr(160000)).toBe("₹1,60,000");
  });
  it("handles null/undefined as zero", () => {
    expect(inr(null)).toBe("₹0");
    expect(inr(undefined)).toBe("₹0");
  });
  it("keeps paise when precise", () => {
    expect(inr(1234.5, true)).toBe("₹1,234.50");
  });
});

describe("dueLabel", () => {
  it("flags past dates as overdue with day count", () => {
    const d = dueLabel(new Date("2026-08-13T18:00:00+05:30"), NOW);
    expect(d.label).toBe("Overdue 3d");
    expect(d.tone).toBe("danger");
  });
  it("marks the same IST day as due today", () => {
    const d = dueLabel(new Date("2026-08-16T23:00:00+05:30"), NOW);
    expect(d.label).toBe("Due today");
    expect(d.tone).toBe("warn");
  });
  it("says tomorrow, then counts days within a week", () => {
    expect(dueLabel(new Date("2026-08-17T10:00:00+05:30"), NOW).label).toBe("Due tomorrow");
    expect(dueLabel(new Date("2026-08-21T10:00:00+05:30"), NOW).label).toBe("In 5d");
  });
  it("is neutral with no date", () => {
    expect(dueLabel(null).tone).toBe("neutral");
  });
});

describe("IST helpers", () => {
  it("startOfTodayIST is midnight IST of the same calendar day", () => {
    const start = startOfTodayIST(NOW);
    expect(start.toISOString()).toBe(new Date("2026-08-16T00:00:00+05:30").toISOString());
  });
  it("parseISTDateTime combines date + time in IST", () => {
    expect(parseISTDateTime("2026-08-20", "09:30").toISOString()).toBe(
      new Date("2026-08-20T09:30:00+05:30").toISOString(),
    );
  });
  it("parseISTDateTime defaults to 18:00 IST when time is missing", () => {
    expect(parseISTDateTime("2026-08-20").toISOString()).toBe(
      new Date("2026-08-20T18:00:00+05:30").toISOString(),
    );
  });
  it("istDateStr and monthKeyIST use the IST calendar", () => {
    // 22:00 UTC on the 16th is already the 17th in IST
    const lateUtc = new Date("2026-08-16T22:00:00Z");
    expect(istDateStr(lateUtc)).toBe("2026-08-17");
    expect(monthKeyIST(lateUtc)).toBe("2026-08");
  });
  it("monthLabel renders a compact label", () => {
    expect(monthLabel("2026-08")).toBe("Aug ’26");
  });
});

describe("initials", () => {
  it("takes the first two words", () => {
    expect(initials("Harsh Pandey")).toBe("HP");
    expect(initials("Kunal")).toBe("K");
  });
});
