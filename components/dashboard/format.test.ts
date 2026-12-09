import { describe, expect, it } from "vitest";

import { formatDate, formatRange, formatRelative } from "./format";

describe("formatRelative", () => {
  const now = Date.now();

  it("returns 'just now' for sub-10-second difference", () => {
    expect(formatRelative(now - 5000)).toBe("just now");
  });

  it("returns minutes ago for sub-hour difference", () => {
    expect(formatRelative(now - 5 * 60 * 1000)).toBe("5 min ago");
  });

  it("returns hours ago for sub-day difference", () => {
    expect(formatRelative(now - 3 * 60 * 60 * 1000)).toBe("3 hours ago");
  });

  it("returns days ago for sub-week difference", () => {
    expect(formatRelative(now - 2 * 24 * 60 * 60 * 1000)).toBe("2 days ago");
  });

  it("falls back to the readable date for older than a week", () => {
    const old = now - 10 * 24 * 60 * 60 * 1000;
    expect(formatRelative(old)).toBe(formatDate(old));
  });
});

describe("formatDate", () => {
  // Noon UTC keeps the calendar day stable in every timezone under test.
  const noon = Date.UTC(2026, 5, 12, 12);

  it("renders a short human date", () => {
    expect(formatDate(noon, "en-US", "UTC")).toBe("Jun 12, 2026");
  });

  it("uses the reader's locale, not ISO ordering", () => {
    expect(formatDate(noon, "en-GB", "UTC")).toBe("12 Jun 2026");
  });

  it("keeps the local calendar day instead of shifting to UTC", () => {
    // 00:30 in Berlin on 13 June is still 12 June in UTC.
    const berlin = Date.UTC(2026, 5, 12, 22, 30);
    expect(formatDate(berlin, "en-GB", "Europe/Berlin")).toBe("13 Jun 2026");
    expect(formatDate(berlin, "en-GB", "UTC")).toBe("12 Jun 2026");
  });
});

describe("formatRange", () => {
  it("joins both dates with an arrow", () => {
    const start = Date.UTC(2026, 5, 12, 12);
    const end = Date.UTC(2026, 5, 19, 12);
    expect(formatRange(start, end, "en-GB", "UTC")).toBe(
      "12 Jun 2026 → 19 Jun 2026",
    );
  });
});
