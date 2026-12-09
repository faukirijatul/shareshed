/**
 * Shared class helpers for the UI primitives. Keeping these in one module means
 * every control gets the same focus treatment required by DESIGN_SYSTEM §8.
 */

/** Visible focus ring — keyboard users must always see where they are. */
export const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

/** Joins optional class lists without the extra whitespace `join` leaves behind. */
export function cx(
  ...values: Array<string | false | null | undefined>
): string {
  return values.filter(Boolean).join(" ");
}
