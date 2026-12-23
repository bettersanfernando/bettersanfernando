import { getGovernmentHotlines } from '../../data/civic/governmentHotlines.ts';
import {
  classifyMessage,
  hasProfanity,
  MAX_MESSAGE_LENGTH,
  redactPersonalDetails,
  withoutProfanity,
} from './guard.ts';
import type { Limits } from './limits.ts';
import { buildMessages } from './prompt.ts';
import {
  FREE_MODELS,
  InferenceError,
  MAX_OUTPUT_TOKENS,
  type FreeModel,
  type Infer,
} from './provider.ts';
import { getAssistantRecord, type AssistantRecord } from './records.ts';
import { CRISIS_LINES, reply, type ReplyId } from './replies.ts';
import { retrieve } from './retrieve.ts';
import { detectLanguage, isUnsupportedScript } from './text.ts';
import { citationsIn, createVerifier } from './verify.ts';

export type AssistantSource = Readonly<{
  number: number;
  title: string;
  href: string;
  officialUrl?: string;
  lastVerified?: string;
}>;

export type AssistantHotline = Readonly<{ label: string; number: string }>;

export type AssistantEvent =
  | { type: 'text'; text: string }
  | { type: 'hotlines'; hotlines: readonly AssistantHotline[] }
  | { type: 'sources'; sources: readonly AssistantSource[] }
  | {
      type: 'done';
      /** `ai` text came from the model; everything else is fixed copy. */
      origin: 'ai' | 'fixed';
      /** Language of the reply, which can differ from the page's. */
      lang: 'en' | 'fil';
      recordIds: readonly string[];
      /** Set when searching the site is the useful next step. */
      searchQuery?: string;
    };

export type AssistantInput = Readonly<{
  message: string;
  locale: 'en' | 'fil';
  /** The resident's own earlier questions. Earlier answers are never accepted. */
  earlierQuestions?: readonly string[];
  recordIds?: readonly string[];
}>;

export type AssistantDeps = Readonly<{
  /** Null runs without AI: fixed replies and matching records only. */
  infer: Infer | null;
  model: FreeModel;
  limits: Limits;
  visitor: string;
  signal: AbortSignal;
  cache?: AnswerCache;
  log?: (event: string) => void;
}>;

type CachedAnswer = { text: string; cited: number[]; storedAt: number };
export type AnswerCache = Map<string, CachedAnswer>;
const CACHE_LIMIT = 200;
const CACHE_MS = 60 * 60 * 1000;

const EMERGENCY_IDS = [
  'national-911',
  'cdrrmo-command-center-help-line',
  'cdrrmo-safru-mobile-hotline',
];
const POLICE_IDS = [
  'san-fernando-police-station-primary-hotline',
  'san-fernando-police-station-secondary-hotline',
];
const FIRE_ID = 'san-fernando-fire-station-hotline';

function hotlines(ids: readonly string[]): AssistantHotline[] {
  return ids.flatMap(id => {
    const line = getGovernmentHotlines().find(item => item.id === id);
    return line ? [{ label: line.organization, number: line.number }] : [];
  });
}

const toSource = (record: AssistantRecord, index: number): AssistantSource => ({
  number: index + 1,
  title: record.title,
  href: record.href,
  officialUrl: record.officialUrl,
  lastVerified: record.lastVerified,
});

export async function* answer(
  input: AssistantInput,
  deps: AssistantDeps
): AsyncGenerator<AssistantEvent> {
  const raw = input.message.trim().slice(0, MAX_MESSAGE_LENGTH);
  const language = detectLanguage(raw, input.locale);
  const lang = language === 'en' ? 'en' : 'fil';

  function* fixed(
    id: ReplyId,
    extra: {
      hotlines?: readonly AssistantHotline[];
      searchQuery?: string;
    } = {}
  ): Generator<AssistantEvent> {
    deps.log?.(id);
    yield { type: 'text', text: reply(id, language) };
    if (extra.hotlines) yield { type: 'hotlines', hotlines: extra.hotlines };
    // Keep the subject so "how much?" still works after "thanks".
    const recordIds = (input.recordIds ?? []).slice(0, 6);
    yield {
      type: 'done',
      origin: 'fixed',
      lang,
      recordIds,
      searchQuery: extra.searchQuery,
    };
  }

  if (!/[\p{L}\p{N}]/u.test(raw)) return yield* fixed('empty');
  if (isUnsupportedScript(raw)) return yield* fixed('unsupported-language');

  const verdict = classifyMessage(raw);
  switch (verdict) {
    case null:
      break;
    case 'crisis':
      return yield* fixed('crisis', { hotlines: CRISIS_LINES });
    case 'emergency':
      return yield* fixed('emergency', {
        hotlines: hotlines([...EMERGENCY_IDS, FIRE_ID, ...POLICE_IDS]),
      });
    case 'abuse-report':
      return yield* fixed('abuse-report', {
        hotlines: hotlines([...POLICE_IDS, 'cdrrmo-safru-mobile-hotline']),
      });
    default:
      return yield* fixed(verdict);
  }

  const question = redactPersonalDetails(withoutProfanity(raw));
  const earlierQuestions = (input.earlierQuestions ?? [])
    .slice(-3)
    .filter(item => classifyMessage(item) === null)
    .map(item => redactPersonalDetails(withoutProfanity(item.slice(0, 200))));
  const priorIds = (input.recordIds ?? [])
    .slice(0, 6)
    .filter(id => getAssistantRecord(id));
  const retrieval = retrieve(question, {
    question: earlierQuestions.at(-1),
    recordIds: priorIds,
  });
  const { records } = retrieval;

  if (retrieval.otherSanFernando) return yield* fixed('other-san-fernando');
  if (records.length === 0) {
    if (hasProfanity(raw)) return yield* fixed('venting');
    if (retrieval.missingSubject) return yield* fixed('which-service');
    return yield* fixed('not-found', {
      searchQuery: retrieval.subject,
    });
  }

  const recordIds = records.map(record => record.id);
  if (retrieval.primary === 1 && records[0].id === 'hotlines') {
    deps.log?.('hotlines');
    yield { type: 'text', text: reply('hotlines', language) };
    yield {
      type: 'hotlines',
      hotlines: hotlines([...EMERGENCY_IDS, FIRE_ID, ...POLICE_IDS]),
    };
    yield { type: 'sources', sources: [toSource(records[0], 0)] };
    yield { type: 'done', origin: 'fixed', lang, recordIds };
    return;
  }

  function* sources(cited: readonly number[]): Generator<AssistantEvent> {
    const used = records
      .map(toSource)
      .filter(({ number }) =>
        cited.length > 0 ? cited.includes(number) : number <= retrieval.primary
      );
    yield { type: 'sources', sources: used };
  }

  function* withoutAi(): Generator<AssistantEvent> {
    deps.log?.('ai-unavailable');
    yield { type: 'text', text: reply('ai-unavailable', language) };
    yield { type: 'sources', sources: records.map(toSource) };
    yield {
      type: 'done',
      origin: 'fixed',
      lang,
      recordIds,
      searchQuery: retrieval.subject,
    };
  }

  // Built from the text the model reads. Folding anything but case, spacing and
  // end punctuation would let a crafted question fill another question's slot.
  const cacheKey = JSON.stringify([
    language,
    question
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .replace(/[\s?.!]+$/, ''),
    recordIds,
    earlierQuestions,
  ]);
  const cached = deps.cache?.get(cacheKey);
  if (cached && Date.now() - cached.storedAt < CACHE_MS) {
    deps.log?.('cached');
    yield { type: 'text', text: cached.text };
    yield* sources(cached.cited);
    yield { type: 'done', origin: 'ai', lang, recordIds };
    return;
  }

  const release = deps.infer ? deps.limits.startAnswer(deps.visitor) : null;
  if (!deps.infer || !release) return yield* withoutAi();

  const messages = buildMessages({
    question,
    earlierQuestions,
    retrieval,
    language,
  });
  // Check against what the model was actually shown, minus the resident's
  // own words, so a fee they made up is not treated as published.
  const verifier = createVerifier(
    records.map((record, index) =>
      index < retrieval.primary ? record.text : record.summary
    ),
    question,
    retrieval.notes.join('\n')
  );

  let text = '';
  let pending = '';
  const accept = (line: string, cited: readonly number[]): string => {
    const checked = line.trim() ? verifier.check(line, cited) : '';
    // Collapse blank lines, including those left by removed sentences.
    if (!checked) return text && !text.endsWith('\n\n') ? '\n' : '';
    return `${checked.trimEnd()}\n`;
  };
  // A list is cited on its last line, so lines wait for the citation (or the
  // blank line) that says which record they must match.
  let waiting: string[] = [];
  const settle = () => {
    const cited = waiting.flatMap(citationsIn);
    const accepted = waiting.map(line => accept(line, cited)).join('');
    waiting = [];
    return accepted;
  };

  let isComplete: boolean;
  let usage = { inputTokens: 0, outputTokens: 0 };
  try {
    for await (const piece of deps.infer(messages, {
      signal: deps.signal,
      onUsage: value => (usage = value),
    })) {
      pending += piece;
      const complete = pending.split('\n');
      pending = complete.pop() ?? '';
      for (const line of complete) {
        waiting.push(line);
        if (line.trim() && citationsIn(line).length === 0) continue;
        const accepted = settle();
        text += accepted;
        if (accepted) yield { type: 'text', text: accepted };
      }
    }
    // A last line cut off by the token limit could end in half a figure.
    const isCutOff = usage.outputTokens >= MAX_OUTPUT_TOKENS;
    if (!isCutOff) waiting.push(pending);
    const last = settle();
    isComplete = !isCutOff;
    if (last.trim()) {
      text += last;
      yield { type: 'text', text: last };
    }
  } catch (error) {
    const reason =
      error instanceof InferenceError ? error.reason : 'unavailable';
    deps.log?.(`inference-${reason}`);
    if (reason === 'quota') deps.limits.markExhausted();
    if (reason === 'cancelled') return;
    if (text.trim()) {
      // Part of the answer is already on screen: point to the full record.
      yield { type: 'text', text: `\n${reply('unconfirmed', language)}` };
      yield* sources([]);
      yield { type: 'done', origin: 'ai', lang, recordIds };
      return;
    }
    return yield* withoutAi();
  } finally {
    release();
    // Providers may omit usage; assume about four characters per token.
    const inputTokens =
      usage.inputTokens ||
      messages.reduce((sum, item) => sum + item.content.length, 0) / 4;
    const outputTokens = usage.outputTokens || text.length / 4;
    const price = FREE_MODELS[deps.model];
    deps.limits.addNeurons(
      (inputTokens * price.input + outputTokens * price.output) / 1_000_000
    );
  }

  if (!text.trim()) return yield* withoutAi();
  const cited = citationsIn(text);
  if (verifier.removedCount() > 0 || !isComplete) {
    deps.log?.('unconfirmed-detail');
    yield { type: 'text', text: `\n${reply('unconfirmed', language)}` };
  } else if (deps.cache) {
    if (deps.cache.size >= CACHE_LIMIT) {
      const oldest = deps.cache.keys().next().value;
      if (oldest !== undefined) deps.cache.delete(oldest);
    }
    deps.cache.set(cacheKey, { text, cited, storedAt: Date.now() });
  }
  yield* sources(cited);
  yield { type: 'done', origin: 'ai', lang, recordIds };
}
