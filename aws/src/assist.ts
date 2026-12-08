import {
  BedrockRuntimeClient,
  ConverseCommand,
} from "@aws-sdk/client-bedrock-runtime";

import { TOOL_CATEGORIES, isToolCategory } from "../../convex/constants";

import { error, json } from "./http";

const MAX_NOTE = 280;
const MAX_DESCRIPTION = 300;

function buildPrompt(note: string): string {
  return [
    "You help a neighbor list a tool on a sharing board.",
    "Reply with ONLY compact JSON on a single line:",
    `{"category":"<one of: ${TOOL_CATEGORIES.join(", ")}>","description":"<one or two sentences, max 300 characters>"}`,
    "No prose, no markdown, no extra keys.",
    `Note: ${note}`,
  ].join("\n");
}

function extractJson(text: string): {
  category?: unknown;
  description?: unknown;
} {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    return {};
  }
  try {
    return JSON.parse(text.slice(start, end + 1)) as {
      category?: unknown;
      description?: unknown;
    };
  } catch {
    return {};
  }
}

/** POST /ai/assist — guardrailed Bedrock suggestion for a tool listing. */
export async function assist(rawBody: string) {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return error(400, "VALIDATION", "Body must be JSON");
  }

  const note = (parsed as { note?: unknown })?.note;
  if (typeof note !== "string") {
    return error(400, "VALIDATION", "note must be a string");
  }
  const trimmed = note.trim();
  if (trimmed.length < 1 || trimmed.length > MAX_NOTE) {
    return error(400, "VALIDATION", `note must be 1-${MAX_NOTE} characters`);
  }

  const client = new BedrockRuntimeClient({
    requestHandler: { requestTimeout: 8000 },
  });
  const command = new ConverseCommand({
    modelId: process.env.BEDROCK_MODEL_ID,
    messages: [{ role: "user", content: [{ text: buildPrompt(trimmed) }] }],
    inferenceConfig: { maxTokens: 300, temperature: 0.2 },
  });

  const response = await client.send(command);
  const text = (response.output?.message?.content ?? [])
    .map((block) => (block as { text?: string }).text ?? "")
    .join("");
  const data = extractJson(text);

  const category =
    typeof data.category === "string" && isToolCategory(data.category)
      ? data.category
      : "other";
  const rawDescription =
    typeof data.description === "string" ? data.description.trim() : "";
  const description = (rawDescription || trimmed).slice(0, MAX_DESCRIPTION);

  // Log sizes only, never content.
  console.log("assist_ok", {
    noteLength: trimmed.length,
    category,
    descriptionLength: description.length,
  });
  return json(200, { category, description });
}
