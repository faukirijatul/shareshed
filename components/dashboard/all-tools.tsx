"use client";

import { useQuery } from "convex/react";
import { useState } from "react";

import { EmptyState } from "@/components/ui/empty-state";
import { Field, inputClass } from "@/components/ui/field";
import { api } from "@/convex/_generated/api";
import { TOOL_CATEGORIES } from "@/convex/constants";

import { imageUrl } from "./format";
import { RequestForm } from "./request-form";
import { ToolCard } from "./tool-card";

export function AllTools() {
  const [category, setCategory] = useState("");
  const tools = useQuery(api.tools.listAll, category ? { category } : {});

  return (
    <div>
      <Field label="Category" className="mb-4 max-w-56">
        {(control) => (
          <select
            {...control}
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className={inputClass}
          >
            <option value="">All</option>
            {TOOL_CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        )}
      </Field>

      {tools === undefined ? (
        <p className="text-muted">Loading…</p>
      ) : tools.length === 0 ? (
        <EmptyState message="No tools match this filter. Try another category, or list one of your own from “My listings”." />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {tools.map((tool) => (
            <ToolCard
              key={tool._id}
              name={tool.name}
              category={tool.category}
              condition={tool.condition}
              status={tool.status}
              description={tool.description}
              imageSrc={imageUrl(tool.imageKey)}
              trustedLender={tool.ownerTrusted}
            >
              {tool.status === "available" && <RequestForm toolId={tool._id} />}
            </ToolCard>
          ))}
        </ul>
      )}
    </div>
  );
}
