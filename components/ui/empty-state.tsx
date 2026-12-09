import type { ReactNode } from "react";

/**
 * Empty state from DESIGN_SYSTEM §5 and §9: a friendly message that explains
 * the next step, with an optional primary action.
 */
export function EmptyState({
  message,
  action,
}: {
  message: string;
  action?: ReactNode;
}) {
  return (
    <div className="border-border bg-surface rounded-xl border border-dashed px-4 py-8 text-center">
      <p className="text-muted text-sm">{message}</p>
      {action && <div className="mt-3 flex justify-center">{action}</div>}
    </div>
  );
}
