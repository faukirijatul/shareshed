import type { ReactNode } from "react";

import { cardClass } from "@/components/ui/card";
import { cx } from "@/components/ui/styles";

import { LoanActivity } from "./loan-activity";
import { StatusPill } from "./status-pill";

/**
 * RequestRow — one borrow request (DESIGN_SYSTEM.md §5): tool, request status,
 * date range or borrower details, the loan status when a loan exists, and the
 * approve / decline / mark-returned actions as children. Render it inside a <ul>.
 */
type RequestRowProps = {
  toolName: string;
  status: string;
  detail: ReactNode;
  loan?: {
    status: string;
    recentActivity?: Array<{
      type: string;
      message: string;
      actor: string;
      createdAt: number;
    }>;
  } | null;
  children?: ReactNode;
  className?: string;
};

export function RequestRow({
  toolName,
  status,
  detail,
  loan,
  children,
  className,
}: RequestRowProps) {
  return (
    <li className={cx(cardClass, className)}>
      <div className="flex items-start justify-between gap-3">
        <span className="font-semibold">{toolName}</span>
        <StatusPill status={status} kind="request" />
      </div>

      <p className="text-muted mt-1 text-sm">{detail}</p>

      {loan && (
        <div className="mt-2">
          <p className="text-muted flex items-center gap-2 text-xs">
            Loan
            <StatusPill status={loan.status} kind="loan" />
          </p>
          <LoanActivity activity={loan.recentActivity ?? []} />
        </div>
      )}

      {children && <div className="mt-3 flex flex-wrap gap-2">{children}</div>}
    </li>
  );
}
