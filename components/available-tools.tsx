import { fetchQuery } from "convex/nextjs";
import { io } from "next/cache";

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
      <p className="text-muted">
        No tools listed yet. Sign in to add the first one.
      </p>
    );
  }

  return (
    <ul className="grid w-full gap-3 sm:grid-cols-2">
      {tools.map((tool) => (
        <li
          key={tool._id}
          className="border-border bg-surface flex items-center justify-between rounded-md border px-4 py-3"
        >
          <span className="font-medium">{tool.name}</span>
          <span className="text-muted text-sm">{tool.category}</span>
        </li>
      ))}
    </ul>
  );
}
