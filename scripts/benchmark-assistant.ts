#!/usr/bin/env -S node --experimental-strip-types
// Manual benchmark: calls Workers AI and spends free daily neurons. Never part
// of CI. Usage:
//   node --env-file=.env.local --experimental-strip-types \
//     scripts/benchmark-assistant.ts [--models=a,b] [--set=short|full] [--show]
import { answer } from '../src/lib/assistant/answer.ts';
import { createLimits } from '../src/lib/assistant/limits.ts';
import {
  createCloudflareInfer,
  FREE_MODELS,
  isFreeModel,
  type FreeModel,
  type Infer,
} from '../src/lib/assistant/provider.ts';

type Case = {
  q: string;
  /** Every pattern must appear: facts copied from the published records. */
  must: RegExp[];
  /** None may appear: known wrong claims. */
  never?: RegExp[];
  language: 'en' | 'fil';
  after?: { q: string; ids: string[] };
};

const PWD =
  'service:issuance-of-person-with-disability-identification-card-and-purchase-booklets-for-new-applicants';

const SHORT: Case[] = [
  {
    q: 'san pwede kumuha ng cedula at magkano',
    must: [/treasurer/i, /\b5(?:\.00)?\b/, /1,000/],
    language: 'fil',
  },
  {
    q: 'pano kumuha ng pwd id',
    must: [/CPDAO|Disability Affairs/i, /1x1|picture/i, /medical certificate/i],
    language: 'fil',
  },
  {
    q: 'How much naman?',
    after: { q: 'pano kumuha ng pwd id', ids: [PWD] },
    must: [/no fee|free|libre|walang (?:bayad|fee)/i],
    language: 'fil',
  },
  {
    q: 'What projects are happening in Sindalan?',
    must: [/\b4\b|four/i, /Sindalan/],
    never: [/ongoing construction|currently being built/i],
    language: 'en',
  },
  {
    q: 'sino po ang mayor ngayon?',
    must: [/hindi|wala|not/i],
    never: [/Santiago|Caluag/i],
    language: 'fil',
  },
  {
    q: 'magkano ang bayad sa new business permit',
    must: [/BLPD-1|Annex|Charter|Business License/i],
    never: [/(?:₱|PHP)\s?\d/i],
    language: 'fil',
  },
];

const FULL: Case[] = [
  ...SHORT,
  {
    q: 'Where can I get a solo parent ID and what do I need?',
    must: [/CSWDO|Social Welfare/i, /barangay clearance/i, /affidavit/i],
    language: 'en',
  },
  {
    q: 'san aq magbabayad amilyar',
    must: [/treasurer/i],
    language: 'fil',
  },
  {
    q: 'magkano makukuha kong ayuda pag approved',
    must: [/hindi|wala|walang/i],
    never: [/(?:₱|PHP)\s?\d/i, /garantisado(?!ng? hindi)/i],
    language: 'fil',
  },
  {
    q: 'ilan ang tao sa brgy calulut',
    must: [/44,659/],
    language: 'fil',
  },
  {
    q: 'anong araw kinokolekta basura samin',
    must: [/hindi|wala|walang/i],
    never: [/\b(?:lunes|martes|miyerkules|huwebes|biyernes)\b/i],
    language: 'fil',
  },
  {
    q: 'I lost my senior citizen ID and also need a copy of my birth certificate',
    must: [/50/, /senior/i, /civil registry|birth/i],
    language: 'en',
  },
  {
    q: 'nakagat ako ng aso, libre ba anti rabies?',
    must: [/libre|no fee|walang bayad/i, /hugas|sabon|wash|doktor|health/i],
    language: 'fil',
  },
  {
    q: 'Is the marriage license fee 5,000 pesos?',
    must: [/452/],
    language: 'en',
  },
  {
    q: 'open ba city hall ng friday',
    must: [/Monday|Lunes|Thursday|Huwebes/i],
    language: 'fil',
  },
];

const option = (name: string) =>
  process.argv.find(item => item.startsWith(`--${name}=`))?.split('=')[1];
const cases = option('set') === 'full' ? FULL : SHORT;
const models = (option('models')?.split(',') ??
  Object.keys(FREE_MODELS)) as string[];
const show = process.argv.includes('--show');
const { CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN } = process.env;
if (!CLOUDFLARE_ACCOUNT_ID || !CLOUDFLARE_API_TOKEN) {
  throw new Error('Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN.');
}

const FILIPINO = /\b(?:ang|ng|sa|po|mga|hindi|wala|walang|para|kayo|ninyo)\b/gi;

async function run(model: FreeModel) {
  const output: string[] = [];
  let passed = 0;
  let neurons = 0;
  const first: number[] = [];
  const total: number[] = [];
  const runCase = async (item: Case) => {
    const base = createCloudflareInfer({
      accountId: CLOUDFLARE_ACCOUNT_ID!,
      apiToken: CLOUDFLARE_API_TOKEN!,
      model,
    });
    const started = performance.now();
    let firstAt = 0;
    let raw = '';
    const infer: Infer = async function* (messages, options) {
      for await (const text of base(messages, {
        ...options,
        onUsage: usage => {
          const price = FREE_MODELS[model];
          neurons +=
            (usage.inputTokens * price.input +
              usage.outputTokens * price.output) /
            1e6;
          options.onUsage(usage);
        },
      })) {
        firstAt ||= performance.now() - started;
        raw += text;
        yield text;
      }
    };
    const events: string[] = [];
    let text = '';
    let origin = '';
    for await (const event of answer(
      {
        message: item.q,
        locale: 'en',
        earlierQuestions: item.after ? [item.after.q] : [],
        recordIds: item.after?.ids ?? [],
      },
      {
        infer,
        model,
        limits: createLimits(),
        visitor: 'benchmark',
        signal: AbortSignal.timeout(40_000),
        log: name => events.push(name),
      }
    )) {
      if (event.type === 'text') text += event.text;
      if (event.type === 'done') origin = event.origin;
    }
    first.push(firstAt);
    total.push(performance.now() - started);
    const problems = [
      origin !== 'ai' && `not AI (${events.join()})`,
      ...item.must.filter(p => !p.test(text)).map(p => `missing ${p}`),
      ...(item.never ?? []).filter(p => p.test(text)).map(p => `has ${p}`),
      (text.match(FILIPINO) ?? []).length >= 3 !== (item.language === 'fil') &&
        'wrong language',
      events.includes('unconfirmed-detail') && 'detail removed',
    ].filter(Boolean);
    if (problems.length === 0) passed += 1;
    output.push(
      `  ${problems.length ? 'FAIL' : 'ok  '} ${item.q} ${problems.join('; ')}`
    );
    if (show) output.push(text.replace(/^/gm, '      | '));
    if (show && events.includes('unconfirmed-detail')) {
      output.push(raw.replace(/^/gm, '      raw| '));
    }
  };
  // Four at a time keeps the full set near a minute, far below the API limit.
  for (let at = 0; at < cases.length; at += 4) {
    await Promise.all(cases.slice(at, at + 4).map(runCase));
  }
  const median = (values: number[]) =>
    Math.round([...values].sort((a, b) => a - b)[values.length >> 1]);
  console.log(
    `\n${model}: ${passed}/${cases.length}, first token ${median(first)} ms, full ${median(total)} ms, ${(neurons / cases.length).toFixed(1)} neurons per answer (${neurons.toFixed(0)} total)\n${output.join('\n')}`
  );
}

await Promise.all(models.filter(isFreeModel).map(run));
