import OpenAI from "openai";
import { internal } from "../_generated/api";

let _client: OpenAI | null = null;

export function getOpenAIClient(): OpenAI {
  if (!_client) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error("AI service is not available. Please try again later.");
    _client = new OpenAI({ apiKey });
  }
  return _client;
}

export const DEFAULT_MODEL = "gpt-4o";
export const CHEAP_MODEL = "gpt-4o-mini";

// Cost per 1M tokens (USD)
const COST_PER_1M: Record<string, { input: number; output: number }> = {
  "gpt-4o": { input: 2.5, output: 10 },
  "gpt-4o-mini": { input: 0.15, output: 0.6 },
};

function estimateCost(
  model: string,
  usage?: { prompt_tokens?: number; completion_tokens?: number }
): number {
  if (!usage) return 0;
  const pricing = COST_PER_1M[model] ?? COST_PER_1M["gpt-4o"];
  const inputCost = ((usage.prompt_tokens ?? 0) / 1_000_000) * pricing.input;
  const outputCost = ((usage.completion_tokens ?? 0) / 1_000_000) * pricing.output;
  return inputCost + outputCost;
}

export async function chatCompletion(
  messages: { role: "system" | "user" | "assistant"; content: string }[],
  options: {
    model?: string;
    temperature?: number;
    maxTokens?: number;
    jsonMode?: boolean;
    seed?: number;
    costCtx?: { runMutation: Function };
  } = {}
): Promise<string> {
  const client = getOpenAIClient();
  const model = options.model ?? DEFAULT_MODEL;
  const response = await client.chat.completions.create({
    model,
    messages,
    temperature: options.temperature ?? 0.7,
    max_tokens: options.maxTokens,
    seed: options.seed,
    response_format: options.jsonMode ? { type: "json_object" } : undefined,
  });

  // Track cost if ctx provided
  if (options.costCtx && response.usage) {
    const cost = estimateCost(model, response.usage);
    if (cost > 0) {
      try {
        await options.costCtx.runMutation(internal.security.recordCost, {
          estimatedCost: cost,
        });
      } catch (e) {
        console.error("Cost tracking failed — budget cap may not trigger:", e);
      }
    }
  }

  return response.choices[0]?.message?.content ?? "";
}

export async function chatCompletionJSON<T = unknown>(
  messages: { role: "system" | "user" | "assistant"; content: string }[],
  options: {
    model?: string;
    temperature?: number;
    maxTokens?: number;
    seed?: number;
    costCtx?: { runMutation: Function };
  } = {}
): Promise<T> {
  const text = await chatCompletion(messages, { ...options, jsonMode: true });
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error("AI returned an invalid response. Please try again.");
  }
}
