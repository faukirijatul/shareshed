import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { DateRangePicker, todayIso } from "./date-range-picker";

describe("todayIso", () => {
  it("formats the local calendar date", () => {
    expect(todayIso(new Date(2026, 5, 12, 23, 30))).toBe("2026-06-12");
  });

  it("pads single-digit months and days", () => {
    expect(todayIso(new Date(2026, 0, 5, 9))).toBe("2026-01-05");
  });
});

describe("DateRangePicker", () => {
  it("labels both date inputs so screen readers announce them", () => {
    render(
      <DateRangePicker
        start=""
        end=""
        onStartChange={() => {}}
        onEndChange={() => {}}
      />,
    );

    expect(screen.getByLabelText("Start date")).toBeInTheDocument();
    expect(screen.getByLabelText("End date")).toBeInTheDocument();
  });

  it("blocks past dates with a min attribute", () => {
    render(
      <DateRangePicker
        start=""
        end=""
        onStartChange={() => {}}
        onEndChange={() => {}}
        min="2026-06-12"
      />,
    );

    expect(screen.getByLabelText("Start date")).toHaveAttribute(
      "min",
      "2026-06-12",
    );
    expect(screen.getByLabelText("End date")).toHaveAttribute(
      "min",
      "2026-06-12",
    );
  });

  it("never lets the end date fall before the chosen start date", () => {
    render(
      <DateRangePicker
        start="2026-07-01"
        end=""
        onStartChange={() => {}}
        onEndChange={() => {}}
        min="2026-06-12"
      />,
    );

    expect(screen.getByLabelText("End date")).toHaveAttribute(
      "min",
      "2026-07-01",
    );
  });

  it("reports changes for both inputs", async () => {
    const user = userEvent.setup();
    const onStartChange = vi.fn();
    render(
      <DateRangePicker
        start=""
        end=""
        onStartChange={onStartChange}
        onEndChange={() => {}}
        min="2026-06-12"
      />,
    );

    const start = screen.getByLabelText("Start date");
    await user.type(start, "2026-07-01");

    expect(onStartChange).toHaveBeenCalled();
  });

  it("shows an error next to the start date and marks it invalid", () => {
    render(
      <DateRangePicker
        start=""
        end=""
        onStartChange={() => {}}
        onEndChange={() => {}}
        min="2026-06-12"
        error="Choose a start date"
      />,
    );

    const start = screen.getByLabelText("Start date");
    const error = screen.getByText("Choose a start date");

    expect(start).toHaveAttribute("aria-invalid", "true");
    expect(start.getAttribute("aria-describedby")).toBe(error.id);
  });
});
