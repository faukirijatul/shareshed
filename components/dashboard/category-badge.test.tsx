import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CategoryBadge } from "./category-badge";

describe("CategoryBadge", () => {
  it("uses the garden tone for garden tools", () => {
    render(<CategoryBadge category="garden" />);

    expect(screen.getByText("garden")).toHaveClass(
      "bg-success-tint",
      "text-success",
    );
  });

  it("uses the accent tone for power tools", () => {
    render(<CategoryBadge category="power tools" />);

    expect(screen.getByText("power tools")).toHaveClass(
      "bg-accent-tint",
      "text-accent-strong",
    );
  });

  it("uses the danger tone for automotive", () => {
    render(<CategoryBadge category="automotive" />);

    expect(screen.getByText("automotive")).toHaveClass(
      "bg-danger-tint",
      "text-danger",
    );
  });

  it("falls back to the muted tone for an unknown category", () => {
    render(<CategoryBadge category="blacksmithing" />);

    expect(screen.getByText("blacksmithing")).toHaveClass(
      "bg-muted-tint",
      "text-muted",
    );
  });
});
