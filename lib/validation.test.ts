import { describe, expect, it } from "vitest";

import { AppError, ERROR_CODES } from "./errors";
import { parseOrThrow, toolCategorySchema } from "./validation";

describe("parseOrThrow", () => {
  it("returns the parsed value for valid input", () => {
    expect(parseOrThrow(toolCategorySchema, "garden")).toBe("garden");
  });

  it("throws a VALIDATION AppError for invalid input", () => {
    try {
      parseOrThrow(toolCategorySchema, "spaceship");
      throw new Error("expected parseOrThrow to throw");
    } catch (error) {
      expect(error).toBeInstanceOf(AppError);
      expect((error as AppError).code).toBe(ERROR_CODES.VALIDATION);
    }
  });
});
