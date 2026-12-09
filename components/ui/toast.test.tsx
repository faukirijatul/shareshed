import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Toast } from "./toast";

describe("Toast", () => {
  it("announces success politely", () => {
    render(<Toast tone="success">Tool listed</Toast>);

    expect(screen.getByRole("status")).toHaveTextContent("Tool listed");
  });

  it("announces errors as an alert", () => {
    render(<Toast tone="error">Could not save tool</Toast>);

    expect(screen.getByRole("alert")).toHaveTextContent("Could not save tool");
  });

  it("defaults to a neutral message", () => {
    render(<Toast>Review before saving</Toast>);

    expect(screen.getByRole("status")).toHaveTextContent(
      "Review before saving",
    );
  });
});
