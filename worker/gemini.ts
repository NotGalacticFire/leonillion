import type { Env } from './lib.ts';

/**
 * Minimal client for Google's Gemini "Interactions" API (free tier).
 * Docs: https://aistudio.google.com/docs/interactions
 *
 * Everything AI-related goes through here, so swapping providers later (e.g. Verity)
 * only means changing this file.
 */

const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/interactions';
const API_REVISION = '2026-05-20';

export class AiUnavailable extends Error {
  constructor(
    public reason: 'no-key' | 'rate-limited' | 'overloaded' | 'timeout' | 'error' | 'bad-output',
    message: string
  ) {
    super(message);
  }
}

export interface GeminiRequest {
  model: string;
  system: string;
  input: string;
  /** JSON Schema; when set, the model must answer with matching JSON. */
  schema?: Record<string, unknown>;
  /** Let the model run Google searches (fact-checking). */
  googleSearch?: boolean;
  maxOutputTokens?: number;
  thinkingLevel?: 'minimal' | 'low' | 'medium' | 'high';
  timeoutMs?: number;
}

interface InteractionStep {
  type?: string;
  content?: { type?: string; text?: string }[];
}

interface InteractionResponse {
  status?: string;
  steps?: InteractionStep[];
  output_text?: string;
  error?: { message?: string };
}

export function aiEnabled(env: Env): boolean {
  return Boolean(env.GEMINI_API_KEY);
}

export async function geminiText(env: Env, req: GeminiRequest): Promise<string> {
  if (!env.GEMINI_API_KEY) throw new AiUnavailable('no-key', 'GEMINI_API_KEY is not set');

  const body: Record<string, unknown> = {
    model: req.model,
    input: req.input,
    system_instruction: req.system,
    store: false,
    generation_config: {
      max_output_tokens: req.maxOutputTokens ?? 4096,
      ...(req.thinkingLevel ? { thinking_level: req.thinkingLevel } : {}),
    },
  };
  if (req.googleSearch) body.tools = [{ type: 'google_search' }];
  if (req.schema) {
    body.response_format = { type: 'text', mime_type: 'application/json', schema: req.schema };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), req.timeoutMs ?? 30_000);
  let res: Response;
  try {
    res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-goog-api-key': env.GEMINI_API_KEY,
        'Api-Revision': API_REVISION,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw new AiUnavailable('timeout', 'Gemini timed out');
    throw new AiUnavailable('error', `Gemini request failed: ${(err as Error).message}`);
  } finally {
    clearTimeout(timer);
  }

  if (res.status === 429) throw new AiUnavailable('rate-limited', `${req.model}: free-tier limit reached`);
  if (res.status === 503) throw new AiUnavailable('overloaded', `${req.model}: temporarily overloaded`);
  const data = (await res.json().catch(() => ({}))) as InteractionResponse;
  if (!res.ok) {
    throw new AiUnavailable('error', `Gemini ${res.status}: ${data.error?.message ?? 'unknown error'}`);
  }

  const text = extractText(data);
  if (!text) {
    throw new AiUnavailable('bad-output', `Gemini returned no text (status ${data.status ?? 'unknown'})`);
  }
  return text;
}

export function extractText(data: InteractionResponse): string {
  if (typeof data.output_text === 'string' && data.output_text.trim()) return data.output_text;
  const parts: string[] = [];
  for (const step of data.steps ?? []) {
    if (step.type !== 'model_output') continue;
    for (const c of step.content ?? []) {
      if ((c.type === 'text' || c.type === undefined) && typeof c.text === 'string') parts.push(c.text);
    }
  }
  return parts.join('').trim();
}

/** Pull the first JSON object or array out of model text (handles ```json fences and chatter). */
export function parseJsonLoose<T>(text: string): T {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fenced ? fenced[1] : text).trim();
  try {
    return JSON.parse(candidate) as T;
  } catch {
    const start = candidate.search(/[[{]/);
    if (start >= 0) {
      const open = candidate[start];
      const close = open === '{' ? '}' : ']';
      const end = candidate.lastIndexOf(close);
      if (end > start) {
        try {
          return JSON.parse(candidate.slice(start, end + 1)) as T;
        } catch {
          // fall through
        }
      }
    }
  }
  throw new AiUnavailable('bad-output', 'Model output was not valid JSON');
}

export async function geminiJson<T>(env: Env, req: GeminiRequest): Promise<T> {
  return parseJsonLoose<T>(await geminiText(env, req));
}

/**
 * Try each model in a comma-separated list (e.g. "gemini-3.8-flash,gemini-4-hydrogen") until one
 * answers. Busy, rate-limited or slow models fall through to the next; other errors stop.
 */
export async function geminiJsonFallback<T>(
  env: Env,
  models: string,
  req: Omit<GeminiRequest, 'model'>
): Promise<{ data: T; model: string }> {
  const list = models.split(',').map((m) => m.trim()).filter(Boolean);
  let last: AiUnavailable | null = null;
  for (const model of list) {
    try {
      return { data: await geminiJson<T>(env, { ...req, model }), model };
    } catch (err) {
      if (!(err instanceof AiUnavailable)) throw err;
      last = err;
      if (!['rate-limited', 'overloaded', 'timeout', 'bad-output'].includes(err.reason)) break;
    }
  }
  throw last ?? new AiUnavailable('error', 'No AI model configured');
}
