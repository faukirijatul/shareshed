"use client";

import { useQuery } from "convex/react";
import { useState } from "react";

import { api } from "@/convex/_generated/api";
import { TOOL_CATEGORIES } from "@/convex/constants";

import { imageUrl } from "./format";
import { RequestForm } from "./request-form";
import { CategoryBadge } from "./category-badge";
import { StatusPill } from "./status-pill";

export function AllTools() {
  const [category, setCategory] = useState("");
  const tools = useQuery(api.tools.listAll, category ? { category } : {});

  return (
    <div>
      <label className="mb-4 flex items-center gap-2 text-sm">
        <span className="text-muted">Category</span>
        <select
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          className="border-border rounded-md border px-2 py-1"
        >
          <option value="">All</option>
          {TOOL_CATEGORIES.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </label>

      {tools === undefined ? (
        <p className="text-muted">Loading…</p>
      ) : tools.length === 0 ? (
        <p className="text-muted">No tools yet.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {tools.map((tool) => (
            <li
              key={tool._id}
              className="border-border bg-surface rounded-md border p-4"
            >
              <div className="flex items-center justify-between">
                <span className="font-medium">{tool.name}</span>
                <StatusPill status={tool.status} kind="tool" />
              </div>
              <p className="text-muted mt-1 text-sm">
                <CategoryBadge category={tool.category} />{" · "}
                {tool.condition}
                {tool.ownerTrusted && (
                  <span className="text-accent bg-accent/20 ml-2 rounded px-1.5 py-0.5 text-xs font-medium">
                    trusted lender
                  </span>
                )}
              </p>
              <p className="mt-2 text-sm">{tool.description}</p>
              {imageUrl(tool.imageKey) && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={imageUrl(tool.imageKey) ?? ""}
                  alt={tool.name}
                  className="border-border mt-2 h-32 w-full rounded-md border object-cover"
                />
              )}
              {tool.status === "available" && <RequestForm toolId={tool._id} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
