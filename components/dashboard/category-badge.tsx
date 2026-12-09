"use client";

/**
 * CategoryBadge — renders a tool category using the DESIGN_SYSTEM.md
 * accent color token, consistent with the Trusted Lender badge already
 * used in all-tools.tsx.
 */
type CategoryBadgeProps = {
  category: string;
  className?: string;
};

export function CategoryBadge({ category, className }: CategoryBadgeProps) {
  return (
    <span
      className={`text-accent bg-accent/20 rounded-md px-2 py-0.5 text-xs font-medium border border-accent/40 ${className ?? ""}`}
    >
      {category}
    </span>
  );
}
