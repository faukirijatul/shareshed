"use client";

import { useMutation } from "convex/react";
import { useState } from "react";
import type { FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Toast } from "@/components/ui/toast";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

import { DateRangePicker } from "./date-range-picker";

export function RequestForm({ toolId }: { toolId: Id<"tools"> }) {
  const createRequest = useMutation(api.requests.create);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [message, setMessage] = useState<{
    text: string;
    tone: "success" | "error";
  } | null>(null);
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
      setMessage({ text: "Request sent", tone: "success" });
      setStart("");
      setEnd("");
    } catch (error) {
      setMessage({
        text: error instanceof Error ? error.message : "Could not send request",
        tone: "error",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-2">
      <DateRangePicker
        start={start}
        end={end}
        onStartChange={setStart}
        onEndChange={setEnd}
        disabled={busy}
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" variant="primary" size="md" disabled={busy}>
          Request to borrow
        </Button>
      </div>
      {message && <Toast tone={message.tone}>{message.text}</Toast>}
    </form>
  );
}
