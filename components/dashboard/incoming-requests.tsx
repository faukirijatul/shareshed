"use client";

import { useMutation, useQuery } from "convex/react";

import { api } from "@/convex/_generated/api";

import { formatRange } from "./format";
import { LoanActivity } from "./loan-activity";
import { StatusPill } from "./status-pill";

export function IncomingRequests() {
  const requests = useQuery(api.requests.listIncoming);
  const approve = useMutation(api.requests.approve);
  const decline = useMutation(api.requests.decline);
  const markReturned = useMutation(api.loans.markReturned);

  if (requests === undefined) {
    return <p className="text-muted">Loading…</p>;
  }
  if (requests.length === 0) {
    return <p className="text-muted">No incoming requests.</p>;
  }

  return (
    <ul className="grid gap-3">
      {requests.map((request) => {
        const loan = request.loan;
        return (
          <li
            key={request._id}
            className="border-border bg-surface rounded-md border p-4"
          >
            <div className="flex items-center justify-between">
              <span className="font-medium">{request.toolName}</span>
              <StatusPill status={request.status} kind="request" />
            </div>
            <p className="text-muted mt-1 text-sm">
              {request.borrowerName} ·{" "}
              {formatRange(request.startDate, request.endDate)}
            </p>

            {request.status === "pending" && (
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => approve({ requestId: request._id })}
                  className="bg-primary text-primary-foreground rounded-md px-3 py-1 text-sm font-medium"
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => decline({ requestId: request._id })}
                  className="border-border rounded-md border px-3 py-1 text-sm"
                >
                  Decline
                </button>
              </div>
            )}

            {loan && (
              <>
                <p className="text-muted mt-1 text-xs">
                  Loan: <StatusPill status={loan.status} kind="loan" />
                </p>
                <LoanActivity activity={loan.recentActivity ?? []} />
              </>
            )}
            {loan && loan.status !== "returned" && (
              <button
                type="button"
                onClick={() => markReturned({ loanId: loan._id })}
                className="border-border mt-2 rounded-md border px-3 py-1 text-sm"
              >
                Mark returned
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
