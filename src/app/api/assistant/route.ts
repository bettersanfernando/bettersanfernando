import { z } from 'zod';
import {
  answer,
  type AnswerCache,
  type AssistantEvent,
} from '../../../lib/assistant/answer';
import { MAX_MESSAGE_LENGTH } from '../../../lib/assistant/guard';
import { createLimits } from '../../../lib/assistant/limits';
import {
  createCloudflareInfer,
  isFreeModel,
  type FreeModel,
} from '../../../lib/assistant/provider';

export const maxDuration = 30;

const DEFAULT_MODEL: FreeModel = '@cf/google/gemma-4-26b-a4b-it';
const MAX_BODY_BYTES = 8_000;

const RequestSchema = z.strictObject({
  message: z.string().max(MAX_MESSAGE_LENGTH),
  locale: z.enum(['en', 'fil']),
  earlierQuestions: z.array(z.string().max(MAX_MESSAGE_LENGTH)).max(3),
  recordIds: z.array(z.string().max(300)).max(6),
});

const limits = createLimits();
const cache: AnswerCache = new Map();

const problem = (status: number, error: string) =>
  Response.json(
    { error },
    { status, headers: { 'Cache-Control': 'no-store' } }
  );

function getInfer() {
  const { CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN, ASSISTANT_AI } =
    process.env;
  const model = isFreeModel(process.env.ASSISTANT_MODEL)
    ? process.env.ASSISTANT_MODEL
    : DEFAULT_MODEL;
  const enabled =
    ASSISTANT_AI !== 'off' && CLOUDFLARE_ACCOUNT_ID && CLOUDFLARE_API_TOKEN;
  return {
    model,
    infer: enabled
      ? createCloudflareInfer({
          accountId: CLOUDFLARE_ACCOUNT_ID,
          apiToken: CLOUDFLARE_API_TOKEN,
          model,
        })
      : null,
  };
}

/** Browsers always send these on a same-site fetch; other sites cannot. */
function isSameSite(request: Request): boolean {
  const site = request.headers.get('sec-fetch-site');
  if (site) return site === 'same-origin';
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  if (!origin || !host) return false;
  return URL.canParse(origin) && new URL(origin).host === host;
}

async function readBody(request: Request): Promise<string | null> {
  if (Number(request.headers.get('content-length')) > MAX_BODY_BYTES) {
    return null;
  }
  const reader = request.body?.getReader();
  if (!reader) return '';
  const decoder = new TextDecoder();
  let size = 0;
  let text = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    size += value.byteLength;
    if (size > MAX_BODY_BYTES) {
      await reader.cancel();
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
}

export async function POST(request: Request) {
  if (!isSameSite(request)) return problem(403, 'forbidden');
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    return problem(415, 'unsupported-type');
  }

  // Set by Vercel and not forwarded from the visitor.
  const visitor = request.headers.get('x-real-ip') ?? 'unknown';
  if (!limits.allowRequest(visitor)) {
    return Response.json(
      { error: 'rate-limited' },
      {
        status: 429,
        headers: { 'Cache-Control': 'no-store', 'Retry-After': '60' },
      }
    );
  }

  const body = await readBody(request);
  if (body === null) return problem(413, 'too-large');
  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    return problem(400, 'invalid');
  }
  const input = RequestSchema.safeParse(json);
  if (!input.success) return problem(400, 'invalid');

  const { infer, model } = getInfer();
  const stopped = new AbortController();
  const events = answer(input.data, {
    infer,
    model,
    limits,
    visitor,
    cache,
    signal: AbortSignal.any([request.signal, stopped.signal]),
    // Outcome names only: never the question, the answer or the visitor.
    log: event => console.info(`assistant:${event}`),
  });

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const { done, value } = await events.next();
        if (done) controller.close();
        else controller.enqueue(encodeEvent(encoder, value));
      } catch {
        console.error('assistant:failed');
        controller.error(new Error('assistant failed'));
      }
    },
    async cancel() {
      stopped.abort();
      await events.return(undefined);
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex',
    },
  });
}

const encodeEvent = (encoder: TextEncoder, event: AssistantEvent) =>
  encoder.encode(`${JSON.stringify(event)}\n`);
