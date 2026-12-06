import { z } from "zod";

import { AppError, ERROR_CODES } from "./errors";

/**
 * Validate untrusted input and throw a typed `VALIDATION` error on failure.
 * Server-side validation is the security boundary; see docs/SECURITY.md.
 */
export function parseOrThrow<TSchema extends z.ZodType>(
  schema: TSchema,
  input: unknown,
): z.output<TSchema> {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new AppError(ERROR_CODES.VALIDATION, result.error.message);
  }
  return result.data;
}

// Mirrors docs/DESIGN_SYSTEM.md sections 6 and 7.
export const TOOL_CATEGORIES = [
  "power tools",
  "garden",
  "kitchen",
  "camping",
  "cleaning",
  "automotive",
  "electronics",
  "other",
] as const;

export const TOOL_CONDITIONS = [
  "new",
  "like-new",
  "good",
  "fair",
  "worn",
] as const;

export const toolCategorySchema = z.enum(TOOL_CATEGORIES);
export const toolConditionSchema = z.enum(TOOL_CONDITIONS);

export type ToolCategory = z.infer<typeof toolCategorySchema>;
export type ToolCondition = z.infer<typeof toolConditionSchema>;
