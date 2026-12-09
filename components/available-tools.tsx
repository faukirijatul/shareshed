import { fetchQuery } from "convex/nextjs";
import { io } from "next/cache";

import { CategoryBadge } from "@/components/dashboard/category-badge";
import { cardClass } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { api } from "@/convex/_generated/api";

async function loadAvailableTools() {
  // The Convex client reads Math.random() synchronously; defer it to request
  // time so it is excluded from the prerendered shell (Cache Components).
  await io();

  try {
    return await fetchQuery(api.tools.listAvailable, { limit: 12 });
  } catch {
    return null;
  }
}

/**
 * Read-only list of available tools. Shows name and category only — never
 * owner details. Rendered inside a <Suspense> boundary because it reads from
 * the network at request time.
 */
export async function AvailableTools() {
  if (!process.env.NEXT_PUBLIC_CONVEX_URL) {
    return (
      <p className="text-muted">
        Tools will appear here once the backend is connected.
      </p>
    );
  }

  const tools = await loadAvailableTools();

  if (tools === null) {
    return (
      <p className="text-muted">
        Could not load tools right now. Please try again later.
      </p>
    );
  }

  if (tools.length === 0) {
    return (
      <EmptyState message="No tools listed yet. Sign in to add the first one." />
    );
  }

  return (
    <ul className="grid w-full gap-3 sm:grid-cols-2">
      {tools.map((tool) => (
        <li
          key={tool._id}
          className={`${cardClass} flex items-center justify-between gap-3`}
        >
          <span className="font-semibold">{tool.name}</span>
          <CategoryBadge category={tool.category} />
        </li>
      ))}
    </ul>
  );
}
