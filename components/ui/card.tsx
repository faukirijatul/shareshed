import type { ReactNode } from "react";

import { cx } from "./styles";

/** Card surface shared by tool cards and request rows (DESIGN_SYSTEM §2). */
export const cardClass = "border-border bg-surface rounded-xl border p-4";

export function Card({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return <div className={cx(cardClass, className)}>{children}</div>;
}
