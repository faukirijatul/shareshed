"use client";

import { useMutation, useQuery } from "convex/react";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { api } from "@/convex/_generated/api";

import { formatRange } from "./format";
import { RequestRow } from "./request-row";

export function MyRequests() {
  const requests = useQuery(api.requests.listMine);
  const markReturned = useMutation(api.loans.markReturned);

  if (requests === undefined) {
    return <p className="text-muted">Loading…</p>;
  }
  if (requests.length === 0) {
    return (
      <EmptyState message="No requests yet. Open “All tools” and send your first request." />
    );
  }

  return (
    <ul className="grid gap-3">
      {requests.map((request) => {
        const loan = request.loan;
        return (
          <RequestRow
            key={request._id}
            toolName={request.toolName}
            status={request.status}
            detail={formatRange(request.startDate, request.endDate)}
            loan={loan}
          >
            {loan && loan.status !== "returned" && (
              <Button
                onClick={() => markReturned({ loanId: loan._id })}
                variant="secondary"
              >
                Mark returned
              </Button>
            )}
          </RequestRow>
        );
      })}
    </ul>
  );
}
