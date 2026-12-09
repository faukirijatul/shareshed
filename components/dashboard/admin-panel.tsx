"use client";

import { useMutation, useQuery } from "convex/react";

import { Button } from "@/components/ui/button";
import { cardClass } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { api } from "@/convex/_generated/api";

import { formatRange } from "./format";
import { LoanActivity } from "./loan-activity";
import { StatusPill } from "./status-pill";
import { ToolCard } from "./tool-card";

export function AdminPanel() {
  const tools = useQuery(api.tools.listAll, {});
  const users = useQuery(api.admin.listUsers);
  const loans = useQuery(api.admin.listLoans);
  const setTrustedLender = useMutation(api.admin.setTrustedLender);
  const removeTool = useMutation(api.admin.removeTool);

  return (
    <div className="grid gap-8">
      <section>
        <h2 className="mb-3 text-xl font-semibold">All listings</h2>
        {tools === undefined ? (
          <p className="text-muted">Loading…</p>
        ) : tools.length === 0 ? (
          <EmptyState message="No tools have been listed yet." />
        ) : (
          <ul className="grid gap-3">
            {tools.map((tool) => (
              <ToolCard
                key={tool._id}
                name={tool.name}
                category={tool.category}
                condition={tool.condition}
                status={tool.status}
                trustedLender={tool.ownerTrusted}
                actions={
                  <Button
                    variant="danger"
                    onClick={() => removeTool({ toolId: tool._id })}
                  >
                    Remove
                  </Button>
                }
              />
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-xl font-semibold">Lenders</h2>
        {users === undefined ? (
          <p className="text-muted">Loading…</p>
        ) : users.length === 0 ? (
          <EmptyState message="No lenders have signed in yet." />
        ) : (
          <ul className="grid gap-3">
            {users.map((user) => (
              <li
                key={user._id}
                className={`${cardClass} flex flex-wrap items-center justify-between gap-3`}
              >
                <div>
                  <span className="font-semibold">{user.name}</span>
                  <p className="text-muted text-sm">
                    {user.email} · {user.role}
                    {user.trustedLender ? " · trusted lender" : ""}
                  </p>
                </div>
                <Button
                  onClick={() =>
                    setTrustedLender({
                      userId: user._id,
                      trusted: !user.trustedLender,
                    })
                  }
                >
                  {user.trustedLender ? "Unmark trusted" : "Mark trusted"}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-xl font-semibold">All loans</h2>
        {loans === undefined ? (
          <p className="text-muted">Loading…</p>
        ) : loans.length === 0 ? (
          <EmptyState message="No loans yet. Loans start when a request is approved." />
        ) : (
          <ul className="grid gap-3">
            {loans.map((loan) => (
              <li key={loan._id} className={cardClass}>
                <div className="flex items-start justify-between gap-3">
                  <span className="font-semibold">{loan.toolName}</span>
                  <StatusPill status={loan.status} kind="loan" />
                </div>
                <p className="text-muted mt-1 text-sm">
                  {loan.borrowerName} → {loan.ownerName} ·{" "}
                  {formatRange(loan.startDate, loan.dueDate)}
                </p>
                <LoanActivity activity={loan.recentActivity ?? []} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
