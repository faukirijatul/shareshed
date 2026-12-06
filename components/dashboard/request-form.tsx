"use client";

import { useMutation } from "convex/react";
import { useState } from "react";
import type { FormEvent } from "react";

import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

export function RequestForm({ toolId }: { toolId: Id<"tools"> }) {
  const createRequest = useMutation(api.requests.create);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      await createRequest({
        toolId,
        startDate: new Date(start).getTime(),
        endDate: new Date(end).getTime(),
      });
      setMessage("Request sent");
      setStart("");
      setEnd("");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not send request",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="mt-3 flex flex-wrap items-center gap-2"
    >
      <input
        type="date"
        value={start}
        onChange={(event) => setStart(event.target.value)}
        required
        aria-label="Start date"
        className="border-border rounded-md border px-2 py-1 text-sm"
      />
      <input
        type="date"
        value={end}
        onChange={(event) => setEnd(event.target.value)}
        required
        aria-label="End date"
        className="border-border rounded-md border px-2 py-1 text-sm"
      />
      <button
        type="submit"
        disabled={busy}
        className="bg-primary text-primary-foreground rounded-md px-3 py-1 text-sm font-medium disabled:opacity-50"
      >
        Request
      </button>
      {message && <span className="text-muted text-sm">{message}</span>}
    </form>
  );
}
