"use client";

import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import type { FormEvent } from "react";

import { api } from "@/convex/_generated/api";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import { TOOL_CATEGORIES, TOOL_CONDITIONS } from "@/convex/constants";

const fieldClass = "w-full rounded-md border border-border px-2 py-1 text-sm";

type FormState = {
  name: string;
  category: string;
  condition: string;
  description: string;
};

const EMPTY_FORM: FormState = {
  name: "",
  category: TOOL_CATEGORIES[0],
  condition: TOOL_CONDITIONS[0],
  description: "",
};

export function MyListings() {
  const tools = useQuery(api.tools.listMine);
  const createTool = useMutation(api.tools.create);
  const updateTool = useMutation(api.tools.update);
  const removeTool = useMutation(api.tools.remove);

  const [editingId, setEditingId] = useState<Id<"tools"> | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      if (editingId) {
        await updateTool({ toolId: editingId, ...form });
        setMessage("Tool updated");
      } else {
        await createTool(form);
        setMessage("Tool listed");
      }
      setEditingId(null);
      setForm(EMPTY_FORM);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not save tool",
      );
    } finally {
      setBusy(false);
    }
  }

  function startEdit(tool: Doc<"tools">) {
    setEditingId(tool._id);
    setForm({
      name: tool.name,
      category: tool.category,
      condition: tool.condition,
      description: tool.description,
    });
    setMessage(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setMessage(null);
  }

  async function onDelete(toolId: Id<"tools">) {
    setMessage(null);
    try {
      await removeTool({ toolId });
      if (editingId === toolId) {
        cancelEdit();
      }
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not delete tool",
      );
    }
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <form
        onSubmit={onSubmit}
        className="border-border bg-surface rounded-md border p-4"
      >
        <h2 className="mb-3 font-semibold">
          {editingId ? "Edit tool" : "List a tool"}
        </h2>
        <div className="grid gap-3">
          <input
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
            placeholder="Name"
            required
            className={fieldClass}
          />
          <select
            value={form.category}
            onChange={(event) =>
              setForm({ ...form, category: event.target.value })
            }
            className={fieldClass}
          >
            {TOOL_CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <select
            value={form.condition}
            onChange={(event) =>
              setForm({ ...form, condition: event.target.value })
            }
            className={fieldClass}
          >
            {TOOL_CONDITIONS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <textarea
            value={form.description}
            onChange={(event) =>
              setForm({ ...form, description: event.target.value })
            }
            placeholder="Short description"
            required
            rows={3}
            className={fieldClass}
          />
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={busy}
              className="bg-primary text-primary-foreground rounded-md px-3 py-1.5 text-sm font-medium disabled:opacity-50"
            >
              {editingId ? "Save changes" : "List tool"}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={cancelEdit}
                className="border-border rounded-md border px-3 py-1.5 text-sm"
              >
                Cancel
              </button>
            )}
          </div>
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
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => startEdit(tool)}
                    className="border-border rounded-md border px-3 py-1 text-sm"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(tool._id)}
                    className="border-border text-danger rounded-md border px-3 py-1 text-sm"
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
