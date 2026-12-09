import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Field, inputClass } from "./field";

describe("Field", () => {
  it("associates the label with the control", () => {
    render(
      <Field label="Name">
        {(control) => <input {...control} className={inputClass} />}
      </Field>,
    );

    expect(screen.getByLabelText("Name")).toBeInTheDocument();
  });

  it("describes the control with its hint", () => {
    render(
      <Field label="Photo" hint="JPEG, PNG, or WebP.">
        {(control) => <input {...control} />}
      </Field>,
    );

    const input = screen.getByLabelText("Photo");
    const hint = screen.getByText("JPEG, PNG, or WebP.");

    expect(input.getAttribute("aria-describedby")).toBe(hint.id);
    expect(input).not.toHaveAttribute("aria-invalid");
  });

  it("marks the control invalid and describes the error", () => {
    render(
      <Field label="Name" hint="Up to 80 characters." error="Name is required">
        {(control) => <input {...control} />}
      </Field>,
    );

    const input = screen.getByLabelText("Name");
    const describedBy =
      input.getAttribute("aria-describedby")?.split(" ") ?? [];

    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(describedBy).toContain(screen.getByText("Name is required").id);
    expect(describedBy).toContain(screen.getByText("Up to 80 characters.").id);
  });
});
