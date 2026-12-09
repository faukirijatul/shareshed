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
    <div className="border-border mt-2 border-t pt-2">
      <h3 className="text-muted mb-1 text-xs font-semibold">Activity</h3>
      <ul className="space-y-1">
        {activity.map((item) => (
          <li
            key={item.createdAt}
            className="text-muted flex flex-wrap items-center gap-1 text-xs"
          >
            <span className="font-semibold">{item.actor}</span>
            {item.message}
            <span className="ml-1">· {formatRelative(item.createdAt)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
