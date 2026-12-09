import { describe, expect, it } from "vitest";

import { formatRelative } from "./format";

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

  it("falls back to date format for older than a week", () => {
    const old = new Date(now - 10 * 24 * 60 * 60 * 1000);
    expect(formatRelative(old.getTime())).toBe(
      old.toISOString().slice(0, 10),
    );
  });
});
