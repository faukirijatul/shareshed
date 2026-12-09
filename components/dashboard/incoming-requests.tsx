"use client";

import { useMutation, useQuery } from "convex/react";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { api } from "@/convex/_generated/api";

import { formatRange } from "./format";
import { RequestRow } from "./request-row";

export function IncomingRequests() {
  const requests = useQuery(api.requests.listIncoming);
  const approve = useMutation(api.requests.approve);
  const decline = useMutation(api.requests.decline);
  const markReturned = useMutation(api.loans.markReturned);

  if (requests === undefined) {
    return <p className="text-muted">Loading…</p>;
  }
  if (requests.length === 0) {
    return (
      <EmptyState message="No incoming requests yet. Requests for your listings will appear here." />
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
            detail={`${request.borrowerName} · ${formatRange(request.startDate, request.endDate)}`}
            loan={loan}
          >
            {request.status === "pending" && (
              <>
                <Button
                  onClick={() => approve({ requestId: request._id })}
                  variant="primary"
                >
                  Approve
                </Button>
                <Button
                  onClick={() => decline({ requestId: request._id })}
                  variant="danger"
                >
                  Decline
                </Button>
              </>
            )}
            {loan && loan.status !== "returned" && (
              <Button onClick={() => markReturned({ loanId: loan._id })}>
                Mark returned
              </Button>
            )}
          </RequestRow>
        );
      })}
    </ul>
  );
}
