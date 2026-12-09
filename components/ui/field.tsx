"use client";

import { useId } from "react";
import type { ReactNode } from "react";

import { cx, focusRing } from "./styles";

/** Control styling for text inputs, selects, and textareas. */
export const inputClass = cx(
  "bg-surface border-border text-foreground w-full rounded-lg border px-2.5 py-2 text-sm",
  focusRing,
);

export type FieldControlProps = {
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
};

type FieldProps = {
  label: string;
  hint?: string;
  error?: string;
  className?: string;
  children: (control: FieldControlProps) => ReactNode;
};

/**
 * Labelled form control (DESIGN_SYSTEM §8). The hint and error are wired to the
 * control with `aria-describedby`, so screen readers announce both, and the
 * error is never communicated by colour alone.
 */
export function Field({ label, hint, error, className, children }: FieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = cx(
    hint ? hintId : undefined,
    error ? errorId : undefined,
  );

  const control: FieldControlProps = { id };
  if (describedBy) {
    control["aria-describedby"] = describedBy;
  }
  if (error) {
    control["aria-invalid"] = true;
  }

  return (
    <div className={className}>
      <label
        htmlFor={id}
        className="text-muted mb-1 block text-xs font-semibold"
      >
        {label}
      </label>
      {children(control)}
      {hint && (
        <p id={hintId} className="text-muted mt-1 text-xs">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-danger mt-1 text-xs">
          {error}
        </p>
      )}
    </div>
  );
}
