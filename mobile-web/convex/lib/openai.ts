import OpenAI from "openai";

let _client: OpenAI | null = null;

export function getOpenAIClient(): OpenAI {
  if (!_client) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error("OPENAI_API_KEY not set in Convex environment");
    _client = new OpenAI({ apiKey });
  }
  return _client;
}

export const DEFAULT_MODEL = "gpt-4o";
export const CHEAP_MODEL = "gpt-4o-mini";

export async function chatCompletion(
  messages: { role: "system" | "user" | "assistant"; content: string }[],
  options: {
    model?: string;
    temperature?: number;
    maxTokens?: number;
    jsonMode?: boolean;
  } = {}
): Promise<string> {
  const client = getOpenAIClient();
  const response = await client.chat.completions.create({
    model: options.model ?? DEFAULT_MODEL,
    messages,
    temperature: options.temperature ?? 0.7,
    max_tokens: options.maxTokens,
    response_format: options.jsonMode ? { type: "json_object" } : undefined,
  });
  return response.choices[0]?.message?.content ?? "";
}

export async function chatCompletionJSON<T = unknown>(
  messages: { role: "system" | "user" | "assistant"; content: string }[],
  options: {
    model?: string;
    temperature?: number;
    maxTokens?: number;
  } = {}
): Promise<T> {
  const text = await chatCompletion(messages, { ...options, jsonMode: true });
  return JSON.parse(text) as T;
}
