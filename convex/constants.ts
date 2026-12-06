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

export type ToolCategory = (typeof TOOL_CATEGORIES)[number];
export type ToolCondition = (typeof TOOL_CONDITIONS)[number];

export function isToolCategory(value: string): value is ToolCategory {
  return (TOOL_CATEGORIES as readonly string[]).includes(value);
}

export function isToolCondition(value: string): value is ToolCondition {
  return (TOOL_CONDITIONS as readonly string[]).includes(value);
}

export const LIMITS = {
  toolName: { min: 2, max: 80 },
  toolDescription: { min: 1, max: 500 },
  listPage: 50,
} as const;
