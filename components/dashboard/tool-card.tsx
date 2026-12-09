import type { ReactNode } from "react";

import { cardClass } from "@/components/ui/card";
import { cx } from "@/components/ui/styles";

import { CategoryBadge } from "./category-badge";
import { StatusPill } from "./status-pill";

/**
 * ToolCard — the single card used for tools (DESIGN_SYSTEM.md §5): name,
 * category badge, condition, and availability status. Actions such as
 * "Request to borrow" are passed as children. Render it inside a <ul>.
 */
type ToolCardProps = {
  name: string;
  category: string;
  condition: string;
  status: string;
  description?: string;
  imageSrc?: string | null;
  trustedLender?: boolean;
  actions?: ReactNode;
  children?: ReactNode;
  className?: string;
};

export function ToolCard({
  name,
  category,
  condition,
  status,
  description,
  imageSrc,
  trustedLender,
  actions,
  children,
  className,
}: ToolCardProps) {
  return (
    <li className={cx(cardClass, className)}>
      <div className="flex items-start justify-between gap-3">
        <span className="font-semibold">{name}</span>
        <div className="flex shrink-0 items-center gap-2">
          <StatusPill status={status} kind="tool" />
          {actions}
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <CategoryBadge category={category} />
        <span className="text-muted text-xs capitalize">{condition}</span>
        {trustedLender && (
          <span className="bg-accent text-foreground rounded-md px-2 py-0.5 text-xs font-semibold">
            Trusted lender
          </span>
        )}
      </div>

      {description && <p className="mt-2 text-sm">{description}</p>}

      {imageSrc && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageSrc}
          alt={name}
          className="border-border mt-3 h-32 w-full rounded-lg border object-cover"
        />
      )}

      {children && <div className="mt-3">{children}</div>}
    </li>
  );
}
