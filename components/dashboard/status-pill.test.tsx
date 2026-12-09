import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { StatusPill } from "./status-pill";

describe("StatusPill", () => {
  it("renders the success token pair for an available tool", () => {
    render(<StatusPill kind="tool" status="available" />);

    const pill = screen.getByText("Available");
    expect(pill).toHaveClass("bg-success-tint", "text-success");
  });

  it("renders the accent token pair for a pending request", () => {
    render(<StatusPill kind="request" status="pending" />);

    const pill = screen.getByText("Pending");
    expect(pill).toHaveClass("bg-accent-tint", "text-accent-strong");
  });

  it("renders the danger token pair for an overdue loan", () => {
    render(<StatusPill kind="loan" status="overdue" />);

    const pill = screen.getByText("Overdue");
    expect(pill).toHaveClass("bg-danger-tint", "text-danger");
  });

  it("renders the muted token pair for an active loan", () => {
    render(<StatusPill kind="loan" status="active" />);

    expect(screen.getByText("Active")).toHaveClass(
      "bg-muted-tint",
      "text-muted",
    );
  });

  it("falls back to the muted tokens for an unknown status", () => {
    render(<StatusPill kind="tool" status="teleported" />);

    expect(screen.getByText("Teleported")).toHaveClass(
      "bg-muted-tint",
      "text-muted",
    );
  });

  it("spells statuses out in words, never colour alone", () => {
    render(<StatusPill kind="tool" status="on_loan" />);

    expect(screen.getByText("On loan")).toBeInTheDocument();
  });
});
