"use client";

import { formatRelative } from "./format";

export function LoanActivity({
  activity,
}: {
  activity: Array<{
    type: string;
    message: string;
    actor: string;
    createdAt: number;
  }>;
}) {
  if (!activity || activity.length === 0) {
    return null;
  }

  return (
    <div className="mt-2 pt-2 border-t border-border">
      <h3 className="text-xs font-semibold text-muted mb-1">Activity</h3>
      <ul className="space-y-1">
        {activity.map((item) => (
          <li key={item.createdAt} className="flex items-center gap-1 text-xs text-muted">
            <span className="font-medium">{item.actor}</span>
            {item.message}
            <span className="ml-1">· {formatRelative(item.createdAt)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
