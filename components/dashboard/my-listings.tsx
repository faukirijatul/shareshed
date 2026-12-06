"use client";

import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import type { FormEvent } from "react";

import { api } from "@/convex/_generated/api";
import { TOOL_CATEGORIES, TOOL_CONDITIONS } from "@/convex/constants";

const fieldClass = "w-full rounded-md border border-border px-2 py-1 text-sm";

export function MyListings() {
  const tools = useQuery(api.tools.listMine);
  const createTool = useMutation(api.tools.create);

  const [name, setName] = useState("");
  const [category, setCategory] = useState<string>(TOOL_CATEGORIES[0]);
  const [condition, setCondition] = useState<string>(TOOL_CONDITIONS[0]);
  const [description, setDescription] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      await createTool({ name, category, condition, description });
      setName("");
      setDescription("");
      setMessage("Tool listed");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not list tool",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <form
        onSubmit={onSubmit}
        className="border-border bg-surface rounded-md border p-4"
      >
        <h2 className="mb-3 font-semibold">List a tool</h2>
        <div className="grid gap-3">
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Name"
            required
            className={fieldClass}
          />
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className={fieldClass}
          >
            {TOOL_CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <select
            value={condition}
            onChange={(event) => setCondition(event.target.value)}
            className={fieldClass}
          >
            {TOOL_CONDITIONS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Short description"
            required
            rows={3}
            className={fieldClass}
          />
          <button
            type="submit"
            disabled={busy}
            className="bg-primary text-primary-foreground rounded-md px-3 py-1.5 text-sm font-medium disabled:opacity-50"
          >
            List tool
          </button>
          {message && <p className="text-muted text-sm">{message}</p>}
        </div>
      </form>

      <div>
        <h2 className="mb-3 font-semibold">My listings</h2>
        {tools === undefined ? (
          <p className="text-muted">Loading…</p>
        ) : tools.length === 0 ? (
          <p className="text-muted">Nothing listed yet.</p>
        ) : (
          <ul className="grid gap-3">
            {tools.map((tool) => (
              <li
                key={tool._id}
                className="border-border bg-surface rounded-md border p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium">{tool.name}</span>
                  <span className="text-muted text-xs">{tool.status}</span>
                </div>
                <p className="text-muted mt-1 text-sm">
                  {tool.category} · {tool.condition}
                </p>
                <p className="mt-2 text-sm">{tool.description}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
