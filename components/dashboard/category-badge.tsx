"use client";

/**
 * CategoryBadge — colour-coded per category (DESIGN_SYSTEM.md §5). Only tokens
 * from the palette in §2 are used, and every tint/text pairing passes WCAG AA;
 * the label always states the category, so colour is a hint rather than a
 * requirement.
 */
type CategoryBadgeProps = {
  category: string;
  className?: string;
};

const categoryTone: Record<string, string> = {
  "power tools": "bg-accent-tint text-accent-strong border-accent/40",
  garden: "bg-success-tint text-success border-success/30",
  kitchen: "bg-accent-tint text-accent-strong border-accent/40",
  camping: "bg-success-tint text-success border-success/30",
  cleaning: "bg-muted-tint text-muted border-muted/30",
  automotive: "bg-danger-tint text-danger border-danger/30",
  electronics: "bg-muted-tint text-muted border-muted/30",
  other: "bg-muted-tint text-muted border-muted/30",
};

const fallbackTone = "bg-muted-tint text-muted border-muted/30";

export function CategoryBadge({ category, className }: CategoryBadgeProps) {
  const tone = categoryTone[category] ?? fallbackTone;

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold capitalize ${tone}${className ? ` ${className}` : ""}`}
    >
      {category}
    </span>
  );
}
