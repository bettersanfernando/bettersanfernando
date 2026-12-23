'use client';

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import {
  ArrowRight,
  ArrowUp,
  ExternalLink,
  Phone,
  RotateCcw,
  Square,
} from 'lucide-react';
import Link from '../../../components/i18n/LocaleLink';
import { usePageT } from '../../../components/i18n/PageMessages';
import { useLocale } from '../../../components/i18n/useLocale';
import { getSearchHref } from '../../../data/navigation';
import { INTL_LOCALES } from '../../../i18n/locale';
import type {
  AssistantEvent,
  AssistantHotline,
  AssistantSource,
} from '../../../lib/assistant/answer';
import AnswerText from './AnswerText';

type Status = 'waiting' | 'done' | 'stopped' | 'failed' | 'rate-limited';

type Turn = {
  id: string;
  question: string;
  text: string;
  sources: readonly AssistantSource[];
  hotlines: readonly AssistantHotline[];
  recordIds: readonly string[];
  searchQuery?: string;
  origin?: 'ai' | 'fixed';
  lang?: 'en' | 'fil';
  status: Status;
};

const STORAGE_KEY = 'bsf-assistant';
const MAX_LENGTH = 500;
const MAX_TURNS = 20;

// Kept in this tab only, so opening a source and coming back keeps the answers.
function readSaved(): Turn[] {
  try {
    const saved: unknown = JSON.parse(
      sessionStorage.getItem(STORAGE_KEY) ?? '[]'
    );
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function save(turns: readonly Turn[]) {
  try {
    if (turns.length === 0) sessionStorage.removeItem(STORAGE_KEY);
    else sessionStorage.setItem(STORAGE_KEY, JSON.stringify(turns));
  } catch {
    // Storage can be blocked or full; the conversation still works.
  }
}

async function* readEvents(response: Response): AsyncGenerator<AssistantEvent> {
  const reader = response
    .body!.pipeThrough(new TextDecoderStream())
    .getReader();
  let buffer = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) return;
    buffer += value;
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';
    for (const line of lines) yield JSON.parse(line);
  }
}

export default function Assistant() {
  const t = usePageT();
  const locale = useLocale();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState('');
  const [announcement, setAnnouncement] = useState<{
    text: string;
    lang?: 'en' | 'fil';
  }>({ text: '' });
  const request = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const latestRef = useRef<HTMLLIElement>(null);
  const busy = turns.at(-1)?.status === 'waiting';

  useEffect(() => {
    // Storage is only readable after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTurns(readSaved());
    return () => request.current?.abort();
  }, []);

  useEffect(() => {
    if (turns.length > 0 && !busy) save(turns);
  }, [turns, busy]);

  const lastId = turns.at(-1)?.id;
  useEffect(() => {
    const latest = latestRef.current;
    if (!request.current || !latest) return;
    latest.scrollIntoView({ block: 'start' });
    // The button just pressed is gone. The question box takes focus, except on
    // touch screens, where the keyboard would cover the answer.
    if (window.matchMedia('(pointer: coarse)').matches)
      latest.querySelector('h2')?.focus({ preventScroll: true });
    else inputRef.current?.focus({ preventScroll: true });
  }, [lastId]);

  async function ask(question: string, previous: readonly Turn[]) {
    const message = question.trim();
    if (!message || request.current) return;
    const controller = new AbortController();
    request.current = controller;

    const answered = previous.filter(turn => turn.status === 'done');
    let turn: Turn = {
      id: crypto.randomUUID(),
      question: message,
      text: '',
      sources: [],
      hotlines: [],
      recordIds: [],
      status: 'waiting',
    };
    const kept = previous.slice(1 - MAX_TURNS);
    const update = (changes: Partial<Turn>) => {
      turn = { ...turn, ...changes };
      // A reset or a page change may already have replaced this request.
      if (request.current === controller) setTurns([...kept, turn]);
    };
    update({});
    setAnnouncement({ text: t('Looking for an answer…') });

    try {
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message,
          locale,
          earlierQuestions: answered.slice(-3).map(item => item.question),
          recordIds: answered.at(-1)?.recordIds ?? [],
        }),
        signal: controller.signal,
      });
      if (!response.ok) {
        update({ status: response.status === 429 ? 'rate-limited' : 'failed' });
      } else {
        for await (const event of readEvents(response)) {
          if (event.type === 'text') update({ text: turn.text + event.text });
          else if (event.type === 'sources') update({ sources: event.sources });
          else if (event.type === 'hotlines') {
            update({ hotlines: event.hotlines });
          } else {
            update({
              status: 'done',
              origin: event.origin,
              lang: event.lang,
              recordIds: event.recordIds,
              searchQuery: event.searchQuery,
            });
          }
        }
        // The connection closed before the server finished.
        if (turn.status === 'waiting') update({ status: 'failed' });
      }
    } catch {
      update({ status: controller.signal.aborted ? 'stopped' : 'failed' });
    }
    if (request.current !== controller) return;
    request.current = null;
    setAnnouncement(
      turn.status === 'done'
        ? {
            text: [
              turn.text.replace(/\*\*|\[\d+\]/g, ''),
              ...turn.hotlines.map(line => `${line.label}: ${line.number}`),
            ].join(' '),
            lang: turn.lang,
          }
        : {
            text:
              turn.status === 'stopped'
                ? t('Answer stopped.')
                : turn.status === 'rate-limited'
                  ? t(
                      'Too many questions at once. Wait a minute, then try again.'
                    )
                  : t('The answer could not be loaded.'),
          }
    );
  }

  function submit(event?: FormEvent) {
    event?.preventDefault();
    if (!input.trim() || request.current) return;
    void ask(input, turns);
    setInput('');
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (
      event.key === 'Enter' &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      submit(event);
    }
  }

  function stop() {
    request.current?.abort();
    inputRef.current?.focus();
  }

  function reset() {
    const active = request.current;
    request.current = null;
    active?.abort();
    setTurns([]);
    save([]);
    setAnnouncement({ text: t('Conversation cleared.') });
    inputRef.current?.focus();
  }

  const suggestions = [
    t('How do I get a business permit?'),
    t('Where can I get a cedula, and how much is it?'),
    t('What do I need for a PWD ID?'),
    t('What projects are published for Barangay Sindalan?'),
  ];
  const checkedOn = (date: string) =>
    new Intl.DateTimeFormat(INTL_LOCALES[locale], {
      dateStyle: 'medium',
      timeZone: 'UTC',
    }).format(new Date(date));

  return (
    <div className="mt-7 sm:mt-8">
      <p role="status" className="sr-only">
        <span lang={announcement.lang}>{announcement.text}</span>
      </p>

      {turns.length === 0 ? (
        <section
          aria-labelledby="assistant-suggestions"
          className="rounded-sm bg-[#F3F6FB] p-5 sm:p-6"
        >
          <h2
            id="assistant-suggestions"
            className="text-base font-bold text-gray-950"
          >
            {t('Try one of these')}
          </h2>
          <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {suggestions.map(suggestion => (
              <li key={suggestion}>
                <button
                  type="button"
                  onClick={() => void ask(suggestion, turns)}
                  className="group flex h-full min-h-11 w-full items-center justify-between gap-3 rounded-sm border border-gray-200 bg-white px-3.5 py-2.5 text-left text-sm font-semibold text-gray-900 transition-colors hover:border-[#0066EB] hover:text-[#0066EB] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#0066EB]"
                >
                  {suggestion}
                  <ArrowRight
                    className="h-4 w-4 shrink-0 text-gray-400 group-hover:text-[#0066EB]"
                    aria-hidden="true"
                  />
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <ol aria-label={t('Conversation')} className="divide-y divide-gray-200">
          {turns.map((turn, index) => {
            const isLast = index === turns.length - 1;
            const waiting = turn.status === 'waiting';
            return (
              <li
                key={turn.id}
                ref={isLast ? latestRef : undefined}
                // Leaves room for the sticky site header.
                className="scroll-mt-44 py-6 first:pt-0"
              >
                <h2
                  tabIndex={-1}
                  className="text-lg font-bold leading-snug text-gray-950 outline-none [overflow-wrap:anywhere]"
                >
                  {turn.question}
                </h2>
                <div className="mt-3" aria-busy={waiting}>
                  {turn.text && (
                    <div lang={turn.lang}>
                      <AnswerText text={turn.text} citeId={turn.id} />
                    </div>
                  )}
                  {waiting && (
                    <p className="mt-2 text-sm text-gray-700 motion-safe:animate-pulse">
                      {turn.text
                        ? t('Still writing…')
                        : t('Checking published records…')}
                    </p>
                  )}

                  {turn.hotlines.length > 0 && (
                    <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                      {turn.hotlines.map(line => (
                        <li key={line.number}>
                          <a
                            href={`tel:${line.number.replace(/[^+\d]/g, '')}`}
                            className="flex min-h-11 items-center gap-3 rounded-sm border border-red-200 bg-white px-3.5 py-2.5 transition-colors hover:border-red-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-700"
                          >
                            <Phone
                              className="h-4 w-4 shrink-0 text-red-700"
                              aria-hidden="true"
                            />
                            <span className="min-w-0">
                              <span className="block text-base font-bold text-red-700">
                                {line.number}
                              </span>
                              <span className="block text-xs text-gray-700">
                                {line.label}
                              </span>
                            </span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}

                  {turn.sources.length > 0 && (
                    <section className="mt-5">
                      <h3 className="text-xs font-semibold text-gray-700">
                        {t('Published records')}
                      </h3>
                      <ol className="mt-1.5 border-t border-gray-200">
                        {turn.sources.map(source => (
                          <li
                            key={source.number}
                            id={`${turn.id}-${source.number}`}
                            className="flex scroll-mt-44 gap-2.5 border-b border-gray-200 py-2.5 text-sm target:bg-[#F3F6FB]"
                          >
                            <span className="font-mono text-xs leading-5 text-gray-700">
                              [{source.number}]
                            </span>
                            <div className="min-w-0">
                              <Link
                                href={source.href}
                                prefetch={false}
                                className="font-semibold text-[#0066EB] hover:underline"
                              >
                                {source.title}
                              </Link>
                              <div className="flex flex-wrap items-center gap-x-3 text-xs text-gray-700">
                                {source.officialUrl && (
                                  <a
                                    href={source.officialUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex min-h-6 items-center gap-1 hover:text-[#0066EB] hover:underline"
                                  >
                                    {t('Official source')}
                                    <ExternalLink
                                      className="h-3 w-3"
                                      aria-hidden="true"
                                    />
                                    <span className="sr-only">
                                      {t('(opens in a new tab)')}
                                    </span>
                                  </a>
                                )}
                                {source.lastVerified && (
                                  <span>
                                    {t('Last checked {{date}}', {
                                      date: checkedOn(source.lastVerified),
                                    })}
                                  </span>
                                )}
                              </div>
                            </div>
                          </li>
                        ))}
                      </ol>
                    </section>
                  )}

                  {turn.searchQuery !== undefined && (
                    <p className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
                      <Link
                        href={getSearchHref(turn.searchQuery)}
                        prefetch={false}
                        className="inline-flex items-center gap-1 text-[#0066EB] hover:underline"
                      >
                        {t('Search the site')}
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                      <Link
                        href="/government/contact"
                        prefetch={false}
                        className="inline-flex items-center gap-1 text-[#0066EB] hover:underline"
                      >
                        {t('Contact the City')}
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </p>
                  )}

                  {turn.status === 'done' && turn.origin === 'ai' && (
                    <p className="mt-3 text-xs text-gray-700">
                      {t(
                        'Written by AI from the records above. Confirm important details with the City office.'
                      )}
                    </p>
                  )}

                  {(turn.status === 'stopped' ||
                    turn.status === 'failed' ||
                    turn.status === 'rate-limited') && (
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-gray-700">
                      <p>
                        {turn.status === 'stopped'
                          ? t('You stopped this answer.')
                          : turn.status === 'rate-limited'
                            ? t(
                                'Too many questions at once. Wait a minute, then try again.'
                              )
                            : t(
                                'The answer could not be loaded. Check your connection and try again.'
                              )}
                      </p>
                      {isLast && (
                        <button
                          type="button"
                          onClick={() =>
                            void ask(turn.question, turns.slice(0, -1))
                          }
                          className="inline-flex min-h-11 items-center gap-1.5 rounded-sm border border-gray-300 px-3 font-semibold text-gray-900 transition-colors hover:border-[#0066EB] hover:text-[#0066EB] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#0066EB]"
                        >
                          <RotateCcw className="h-4 w-4" aria-hidden="true" />
                          {t('Try again')}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <form
        onSubmit={submit}
        className="sticky bottom-0 mt-5 bg-white pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2"
      >
        <label htmlFor="assistant-question" className="sr-only">
          {t('Your question')}
        </label>
        <div className="flex items-end gap-2 rounded-sm border border-gray-400 bg-white p-2 focus-within:border-[#0066EB] focus-within:ring-1 focus-within:ring-[#0066EB]">
          <textarea
            id="assistant-question"
            ref={inputRef}
            value={input}
            onChange={event => setInput(event.target.value)}
            onKeyDown={handleKeyDown}
            maxLength={MAX_LENGTH}
            rows={1}
            enterKeyHint="send"
            autoComplete="off"
            aria-describedby="assistant-notice"
            placeholder={t('Type your question')}
            className="field-sizing-content max-h-40 min-h-11 min-w-0 flex-1 resize-none bg-transparent px-2 py-2.5 text-base leading-6 text-gray-950 outline-none placeholder:text-gray-700"
          />
          {busy ? (
            // The keys stop React from turning Stop into the submit button
            // mid-click, which would send whatever is typed in the box.
            <button
              key="stop"
              type="button"
              onClick={stop}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-gray-400 text-gray-900 transition-colors hover:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0066EB]"
              aria-label={t('Stop answering')}
            >
              <Square className="h-4 w-4 fill-current" aria-hidden="true" />
            </button>
          ) : (
            <button
              key="send"
              type="submit"
              disabled={!input.trim()}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm bg-[#0066EB] text-white transition-colors hover:bg-[#0052BC] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0066EB] disabled:bg-gray-200 disabled:text-gray-700"
              aria-label={t('Send question')}
            >
              <ArrowUp className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>
      </form>
      <div className="mt-2 flex items-start justify-between gap-4">
        <p
          id="assistant-notice"
          className="text-xs leading-relaxed text-gray-700"
        >
          {t(
            'Not a City Government service. Questions are processed by Cloudflare’s AI service, so leave out ID numbers and private details. Your conversation stays in this tab.'
          )}
        </p>
        {turns.length > 0 && (
          <button
            type="button"
            onClick={reset}
            className="-my-2 min-h-11 shrink-0 text-xs font-semibold text-[#0066EB] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#0066EB]"
          >
            {t('Start over')}
          </button>
        )}
      </div>
    </div>
  );
}
