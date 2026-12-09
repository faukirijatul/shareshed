"use client";

import { useAction, useMutation, useQuery } from "convex/react";
import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";

import { Button, buttonClass } from "@/components/ui/button";
import { cardClass } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, inputClass } from "@/components/ui/field";
import { Toast } from "@/components/ui/toast";
import { api } from "@/convex/_generated/api";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import { TOOL_CATEGORIES, TOOL_CONDITIONS } from "@/convex/constants";

import { imageUrl } from "./format";
import { ToolCard } from "./tool-card";

function isToolCategory(value: string): boolean {
  return (TOOL_CATEGORIES as readonly string[]).includes(value);
}

// The AWS features (Bedrock assist, S3 image upload) are off until configured.
const awsEnabled = process.env.NEXT_PUBLIC_AWS_ENABLED === "true";

type FormState = {
  name: string;
  category: string;
  condition: string;
  description: string;
  imageKey: string | undefined;
};

type Message = { text: string; tone: "success" | "error" | "info" };

const EMPTY_FORM: FormState = {
  name: "",
  category: TOOL_CATEGORIES[0],
  condition: TOOL_CONDITIONS[0],
  description: "",
  imageKey: undefined,
};

export function MyListings() {
  const tools = useQuery(api.tools.listMine);
  const createTool = useMutation(api.tools.create);
  const updateTool = useMutation(api.tools.update);
  const removeTool = useMutation(api.tools.remove);
  const suggest = useAction(api.aws.suggest);
  const presignUpload = useAction(api.aws.presignUpload);

  const [editingId, setEditingId] = useState<Id<"tools"> | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [message, setMessage] = useState<Message | null>(null);
  const [busy, setBusy] = useState(false);
  const [aiNote, setAiNote] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [imageBusy, setImageBusy] = useState(false);

  async function onSuggest() {
    const note = aiNote.trim();
    if (!note) {
      setMessage({
        text: "Describe the tool first, then ask the assistant.",
        tone: "info",
      });
      return;
    }
    setAiBusy(true);
    setMessage(null);
    try {
      const result = await suggest({ note });
      setForm((current) => ({
        ...current,
        category: isToolCategory(result.category)
          ? result.category
          : current.category,
        description: result.description,
      }));
      setMessage({
        text: "Suggestion ready — review before saving.",
        tone: "success",
      });
    } catch (error) {
      setMessage({
        text:
          error instanceof Error
            ? error.message
            : "Could not reach the assistant",
        tone: "error",
      });
    } finally {
      setAiBusy(false);
    }
  }

  async function onPickImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }
    setImageBusy(true);
    setMessage(null);
    try {
      const { uploadUrl, key } = await presignUpload({
        contentType: file.type,
      });
      const response = await fetch(uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      });
      if (!response.ok) {
        throw new Error("Upload failed");
      }
      setForm((current) => ({ ...current, imageKey: key }));
      setMessage({ text: "Image uploaded.", tone: "success" });
    } catch (error) {
      setMessage({
        text: error instanceof Error ? error.message : "Could not upload image",
        tone: "error",
      });
    } finally {
      setImageBusy(false);
    }
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      if (editingId) {
        await updateTool({ toolId: editingId, ...form });
        setMessage({ text: "Tool updated", tone: "success" });
      } else {
        await createTool(form);
        setMessage({ text: "Tool listed", tone: "success" });
      }
      setEditingId(null);
      setForm(EMPTY_FORM);
      setAiNote("");
    } catch (error) {
      setMessage({
        text: error instanceof Error ? error.message : "Could not save tool",
        tone: "error",
      });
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
      imageKey: tool.imageKey,
    });
    setMessage(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setAiNote("");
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
      setMessage({
        text: error instanceof Error ? error.message : "Could not delete tool",
        tone: "error",
      });
    }
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <form id="list-tool-form" onSubmit={onSubmit} className={cardClass}>
        <h2 className="mb-3 text-xl font-semibold">
          {editingId ? "Edit tool" : "List a tool"}
        </h2>

        {awsEnabled && (
          <div className="border-border mb-3 rounded-lg border p-3">
            <Field
              label="Describe it (AI assist)"
              hint="The assistant suggests a category and description for you to review."
            >
              {(control) => (
                <textarea
                  {...control}
                  value={aiNote}
                  onChange={(event) => setAiNote(event.target.value)}
                  placeholder="e.g. cordless drill with two batteries"
                  rows={2}
                  maxLength={280}
                  className={inputClass}
                />
              )}
            </Field>
            <Button
              className="mt-2"
              onClick={onSuggest}
              disabled={aiBusy}
              aria-busy={aiBusy}
            >
              {aiBusy ? "Thinking…" : "Suggest category & description"}
            </Button>
          </div>
        )}

        <div className="grid gap-3">
          <Field label="Name">
            {(control) => (
              <input
                {...control}
                value={form.name}
                onChange={(event) =>
                  setForm({ ...form, name: event.target.value })
                }
                placeholder="Cordless drill"
                required
                maxLength={80}
                className={inputClass}
              />
            )}
          </Field>

          <Field label="Category">
            {(control) => (
              <select
                {...control}
                value={form.category}
                onChange={(event) =>
                  setForm({ ...form, category: event.target.value })
                }
                className={inputClass}
              >
                {TOOL_CATEGORIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            )}
          </Field>

          <Field label="Condition">
            {(control) => (
              <select
                {...control}
                value={form.condition}
                onChange={(event) =>
                  setForm({ ...form, condition: event.target.value })
                }
                className={inputClass}
              >
                {TOOL_CONDITIONS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            )}
          </Field>

          <Field label="Description">
            {(control) => (
              <textarea
                {...control}
                value={form.description}
                onChange={(event) =>
                  setForm({ ...form, description: event.target.value })
                }
                placeholder="Short description"
                required
                rows={3}
                maxLength={500}
                className={inputClass}
              />
            )}
          </Field>

          {awsEnabled && (
            <Field label="Photo" hint="JPEG, PNG, or WebP.">
              {(control) => (
                <>
                  <input
                    {...control}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={onPickImage}
                    disabled={imageBusy}
                    className="text-sm"
                  />
                  {form.imageKey && imageUrl(form.imageKey) && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={imageUrl(form.imageKey) ?? ""}
                      alt="Tool preview"
                      className="border-border mt-2 h-24 w-24 rounded-lg border object-cover"
                    />
                  )}
                </>
              )}
            </Field>
          )}

          <div className="flex flex-wrap gap-2">
            <Button type="submit" variant="primary" size="md" disabled={busy}>
              {editingId ? "Save changes" : "List tool"}
            </Button>
            {editingId && (
              <Button size="md" onClick={cancelEdit}>
                Cancel
              </Button>
            )}
          </div>

          {message && <Toast tone={message.tone}>{message.text}</Toast>}
        </div>
      </form>

      <div>
        <h2 className="mb-3 text-xl font-semibold">My listings</h2>
        {tools === undefined ? (
          <p className="text-muted">Loading…</p>
        ) : tools.length === 0 ? (
          <EmptyState
            message="Nothing listed yet. Add your first tool with the form."
            action={
              <a
                href="#list-tool-form"
                className={buttonClass({ variant: "primary" })}
              >
                List a tool
              </a>
            }
          />
        ) : (
          <ul className="grid gap-3">
            {tools.map((tool) => (
              <ToolCard
                key={tool._id}
                name={tool.name}
                category={tool.category}
                condition={tool.condition}
                status={tool.status}
                description={tool.description}
                actions={
                  <>
                    <Button onClick={() => startEdit(tool)}>Edit</Button>
                    <Button variant="danger" onClick={() => onDelete(tool._id)}>
                      Delete
                    </Button>
                  </>
                }
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
