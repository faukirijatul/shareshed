"use client";

import { useMutation, useQuery } from "convex/react";

import { api } from "@/convex/_generated/api";

import { formatRange } from "./format";
import { StatusPill } from "./status-pill";
import { LoanActivity } from "./loan-activity";

export function AdminPanel() {
  const tools = useQuery(api.tools.listAll, {});
  const users = useQuery(api.admin.listUsers);
  const loans = useQuery(api.admin.listLoans);
  const setTrustedLender = useMutation(api.admin.setTrustedLender);
  const removeTool = useMutation(api.admin.removeTool);

  return (
    <div className="grid gap-8">
      <section>
        <h2 className="mb-3 font-semibold">All listings</h2>
        {tools === undefined ? (
          <p className="text-muted">Loading…</p>
        ) : tools.length === 0 ? (
          <p className="text-muted">No tools.</p>
        ) : (
          <ul className="grid gap-3">
            {tools.map((tool) => (
              <li
                key={tool._id}
                className="border-border bg-surface flex items-center justify-between rounded-md border p-4"
              >
                <div>
                  <span className="font-medium">{tool.name}</span>
                  <p className="text-muted text-sm">
                    {tool.category} ·{" "}
                    <StatusPill status={tool.status} kind="tool" />
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => removeTool({ toolId: tool._id })}
                  className="border-border text-danger rounded-md border px-3 py-1 text-sm"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-3 font-semibold">Lenders</h2>
        {users === undefined ? (
          <p className="text-muted">Loading…</p>
        ) : (
          <ul className="grid gap-3">
            {users.map((user) => (
              <li
                key={user._id}
                className="border-border bg-surface flex items-center justify-between rounded-md border p-4"
              >
                <div>
                  <span className="font-medium">{user.name}</span>
                  <p className="text-muted text-sm">
                    {user.email} · {user.role}
                    {user.trustedLender ? " · trusted lender" : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setTrustedLender({
                      userId: user._id,
                      trusted: !user.trustedLender,
                    })
                  }
                  className="border-border rounded-md border px-3 py-1 text-sm"
                >
                  {user.trustedLender ? "Unmark trusted" : "Mark trusted"}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-3 font-semibold">All loans</h2>
        {loans === undefined ? (
          <p className="text-muted">Loading…</p>
        ) : loans.length === 0 ? (
          <p className="text-muted">No loans.</p>
        ) : (
          <ul className="grid gap-3">
            {loans.map((loan) => (
              <li
                key={loan._id}
                className="border-border bg-surface rounded-md border p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium">{loan.toolName}</span>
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
