import type { ChatMessage } from './prompt.ts';

// Neurons per million tokens, from the Workers AI pricing page (2026-12-14).
// Only models that run on the Workers Free plan are listed, so a typo or an
// environment change cannot select one that needs a paid plan.
export const FREE_MODELS = {
  '@cf/google/gemma-4-26b-a4b-it': { input: 9091, output: 27273 },
  '@cf/zai-org/glm-4.7-flash': { input: 5500, output: 36400 },
  '@cf/openai/gpt-oss-20b': { input: 18182, output: 27273 },
  '@cf/openai/gpt-oss-120b': { input: 31818, output: 68182 },
  '@cf/aisingapore/gemma-sea-lion-v4-27b-it': { input: 31876, output: 50488 },
  '@cf/mistralai/mistral-small-3.1-24b-instruct': {
    input: 31876,
    output: 50488,
  },
  '@cf/meta/llama-4-scout-17b-16e-instruct': { input: 24545, output: 77273 },
  '@cf/meta/llama-3.3-70b-instruct-fp8-fast': { input: 26668, output: 204805 },
} as const;

export type FreeModel = keyof typeof FREE_MODELS;

export const isFreeModel = (value: string | undefined): value is FreeModel =>
  value !== undefined && Object.hasOwn(FREE_MODELS, value);

export type InferenceFailure =
  'quota' | 'busy' | 'timeout' | 'cancelled' | 'invalid' | 'unavailable';

export class InferenceError extends Error {
  readonly reason: InferenceFailure;
  constructor(reason: InferenceFailure) {
    super(`Inference failed: ${reason}`);
    this.reason = reason;
  }
}

export type Usage = { inputTokens: number; outputTokens: number };

export type Infer = (
  messages: readonly ChatMessage[],
  options: { signal: AbortSignal; onUsage: (usage: Usage) => void }
) => AsyncIterable<string>;

export const MAX_OUTPUT_TOKENS = 450;
const TIMEOUT_MS = 25_000;

function readChunk(data: string): { text: string; usage?: Usage } {
  const chunk = JSON.parse(data);
  const text = chunk?.choices?.[0]?.delta?.content ?? chunk?.response ?? '';
  const usage = chunk?.usage;
  return {
    text: typeof text === 'string' ? text : '',
    usage:
      typeof usage?.prompt_tokens === 'number'
        ? {
            inputTokens: usage.prompt_tokens,
            outputTokens: usage.completion_tokens ?? 0,
          }
        : undefined,
  };
}

export function createCloudflareInfer(config: {
  accountId: string;
  apiToken: string;
  model: FreeModel;
  fetch?: typeof fetch;
}): Infer {
  const request = config.fetch ?? fetch;
  return async function* infer(messages, { signal, onUsage }) {
    const timeout = AbortSignal.timeout(TIMEOUT_MS);
    const abortReason = () =>
      new InferenceError(signal.aborted ? 'cancelled' : 'timeout');
    let response: Response;
    try {
      response = await request(
        `https://api.cloudflare.com/client/v4/accounts/${config.accountId}/ai/run/${config.model}`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${config.apiToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messages,
            stream: true,
            stream_options: { include_usage: true },
            max_tokens: MAX_OUTPUT_TOKENS,
            temperature: 0.2,
            chat_template_kwargs: { enable_thinking: false },
          }),
          signal: AbortSignal.any([signal, timeout]),
        }
      );
    } catch {
      if (signal.aborted || timeout.aborted) throw abortReason();
      throw new InferenceError('unavailable');
    }

    if (!response.ok || !response.body) {
      // The body may name the account, so only its error codes are read.
      const body = await response.text().catch(() => '');
      if (/"(?:internal_)?code":\s*3036|daily free allocation/.test(body)) {
        throw new InferenceError('quota');
      }
      throw new InferenceError(
        response.status === 429 ? 'busy' : 'unavailable'
      );
    }

    const reader = response.body
      .pipeThrough(new TextDecoderStream())
      .getReader();
    let buffer = '';
    let received = false;
    try {
      while (true) {
        const { done, value } = await reader.read();
        buffer += value ?? '';
        const events = buffer.split(/\r?\n/);
        buffer = done ? '' : (events.pop() ?? '');
        for (const event of events) {
          if (!event.startsWith('data:')) continue;
          const data = event.slice(5).trim();
          if (!data || data === '[DONE]') continue;
          let chunk;
          try {
            chunk = readChunk(data);
          } catch {
            throw new InferenceError('invalid');
          }
          if (chunk.usage) onUsage(chunk.usage);
          if (chunk.text) {
            received = true;
            yield chunk.text;
          }
        }
        if (done) break;
      }
    } catch (error) {
      if (error instanceof InferenceError) throw error;
      if (signal.aborted || timeout.aborted) throw abortReason();
      throw new InferenceError('unavailable');
    } finally {
      await reader.cancel().catch(() => {});
    }
    if (!received) throw new InferenceError('invalid');
  };
}
