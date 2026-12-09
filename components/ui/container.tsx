import type { ReactNode } from "react";

import { cx } from "./styles";

/**
 * Layout container from DESIGN_SYSTEM §4: 1120px max width with the 24px page
 * gutter. Every page wraps its content in this so the grid lines up.
 */
export function Container({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cx("max-w-layout mx-auto w-full px-6", className)}>
      {children}
    </div>
  );
}
