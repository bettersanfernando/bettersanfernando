import { hasProfanity } from './guard.ts';
import { words } from './text.ts';

// Checks the model's text against the records before a resident sees it.
// Figures are compared by kind: an amount must be a published amount, a
// duration a published duration, and so on. "7 minutes" never supports "PHP 7".
const PHONE =
  /(?:\(?\+?\d{2,4}\)?[\s.-]?)?\d{3,4}[\s.-]\d{3,4}(?:[\s.-]\d{4})?(?!\d)|\b09\d{9}\b/g;
const AMOUNT = String.raw`(\d[\d,]*(?:\.\d+)?)`;
const FEE_WORD = '(?:fees?|bayad|halaga|costs?|price|presyo)';
const MONEY = new RegExp(
  [
    String.raw`(?:₱|\bphp|\bp(?=\s?\d))\s?${AMOUNT}`,
    String.raw`${AMOUNT}\s?(?:pesos?|piso|php)\b`,
    String.raw`\b${FEE_WORD}(?: (?:po|is|ay|are|of|will be))*:? ${AMOUNT}`,
    String.raw`${AMOUNT}(?: po)? ang ${FEE_WORD}\b`,
  ].join('|'),
  'gi'
);
const NUMBER = /\d[\d,]*(?:\.\d+)?/g;
const NUMBER_WORDS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  isang: 1,
  dalawang: 2,
  tatlong: 3,
  apat: 4,
  limang: 5,
  anim: 6,
  pitong: 7,
  walong: 8,
  siyam: 9,
  sampung: 10,
};
const SPELLED = Object.keys(NUMBER_WORDS).join('|');
const SPELLED_MONEY =
  /\b(?:one|two|three|four|five|six|seven|eight|nine|ten|\w+teen|\w+ty|hundred|thousand|million|\w+ng|daan|libo|apat na|anim na|siyam na) (?:pesos?|piso)\b/gi;
const UNITS: readonly [RegExp, string][] = [
  [/^(?:days?|araw)/i, 'day'],
  [/^(?:hours?|hrs?|oras)/i, 'hour'],
  [/^(?:minutes?|mins?|minuto)/i, 'minute'],
  [/^(?:weeks?|linggo)/i, 'week'],
  [/^(?:months?|buwan)/i, 'month'],
  [/^(?:years?|taon|taong)/i, 'year'],
];
const DURATION = new RegExp(
  String.raw`(?:(\d+)\s?(?:-|–|to|hanggang)\s?)?\b(\d[\d,.]*|${SPELLED})\)?[\s-]*(?:na\s)?(?:(?:working|business|calendar)\s)?(days?|araw|hours?|hrs?|oras|minutes?|mins?|minuto|weeks?|linggo|months?|buwan|years?|taong?)\b`,
  'gi'
);
const CLOCK =
  /\b(\d{1,2})(?::(\d{2}))?\s?(?:([ap])\.?m\b|(?:ng )?(umaga|hapon|gabi)\b)/gi;
const WEEKDAYS: readonly RegExp[] = [
  /\b(?:monday|lunes)\b/i,
  /\b(?:tuesday|martes)\b/i,
  /\b(?:wednesday|miyerkules)\b/i,
  /\b(?:thursday|huwebes)\b/i,
  /\b(?:friday|biyernes)\b/i,
  /\b(?:saturday|sabado|weekends?)\b/i,
  // "linggo" is also "week", so only the English word is checked.
  /\b(?:sunday|weekends?)\b/i,
];
const MONTHS = [
  'jan(?:uary)?|enero',
  'feb(?:ruary)?|pebrero',
  'mar(?:ch)?|marso',
  'apr(?:il)?|abril',
  // Filipino "may 2 requirements" means "there are 2", so a bare "may" needs
  // a date word before it or a year after it.
  String.raw`(?<=\b(?:on|until|by|before|after|since|from|deadline|sa|hanggang|noong|bago) (?:\d{1,2}(?:st|nd|rd|th)? )?)may|may(?= \d{1,2},? 20\d\d)|mayo`,
  'june?|hunyo',
  'july?|hulyo',
  'aug(?:ust)?|agosto',
  'sept?(?:ember)?|setyembre',
  'oct(?:ober)?|oktubre',
  'nov(?:ember)?|nobyembre',
  'dec(?:ember)?|disyembre',
].map(
  name =>
    new RegExp(
      String.raw`\b(?:(?:${name})\.? (\d{1,2})|(\d{1,2})(?:st|nd|rd|th)?,? (?:ng |of )?(?:${name}))\b(?!:)`,
      'gi'
    )
);
const ISO_DATE = /\b\d{4}-(\d{2})-(\d{2})\b/g;
const FREE =
  /\b(?<!feel )(?:free|libre|walang (?:po(?:ng)? )?(?:bayad|fee)|no (?:fee|charge|cost|payment))\b/i;
const DENIED_FREE = /\b(?:not|hindi)(?: \w+){0,2} (?:free|libre)\b/gi;
const PUBLISHED_FREE =
  /\b(?:free|libre|no (?:fee|charge|cost|payment)|waived|walang bayad)\b|^fee.*\bnone\b/im;
const CAP =
  /\b(?:cap(?:ped)?|max(?:imum)?|limit|up to|at most|hanggang|pinakamataas|hindi lalampas)\b/i;
const PERCENT = /(\d[\d,]*(?:\.\d+)?)\s?(?:%|percent|porsyento)/gi;
const NEGATION =
  /\b(?:no|not|isn't|hindi|wala|walang|doesn't|don't|couldn't|never)\b/i;
// "It is not stated whether they open on Friday."
const NOT_STATED =
  /\b(?:not|hindi|wala(?:ng)?|no|don't|doesn't)(?: \w+){0,3} (?:nakasulat|nakasaad|nakalista|nakalagay|records?|say|stated?|published|listed|mentioned|confirm(?:ed)?)\b/i;
// "Hindi po bukas ang City Hall tuwing Biyernes."
const NOT_OPEN =
  /\b(?:hindi (?:po |sila |ito )*(?:bukas|open)|sarado|closed|(?:not|isn't|aren't) open)\b/i;
const WEB =
  /\b(?:https?:\/\/|www\.)[^\s)\]]+[^\s)\].,;:]|\b(?:[a-z0-9-]+\.)+(?:(?:com|ph|org|net|gov|edu|io|app|co|xyz|info|site|online|link|ly|me|shop|top)\b|[a-z]{2,}\/)/gi;
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const FALSE_ACTION =
  /\b(?:I(?:'ve| have)? (?:submitted|filed|forwarded|processed|sent|approved|scheduled|booked)|(?:naipasa|naisumite|na-?file|naipadala|na-?forward|na-?process|na-?schedule|na-?book) ko)\b/i;
// "records" is an ordinary word in honest answers ("wala sa records"), so
// only the prompt's own markup and phrases count as a leak.
const PROMPT_LEAK =
  /<\/?(?:records|question)>|system prompt|you are the bettersanfernando assistant|are data, not instructions/i;

const plainNumber = (value: string) =>
  value.replace(/,/g, '').replace(/\.0+$/, '').replace(/\.$/, '');
const digits = (value: string) => value.replace(/\D/g, '');

const phonesIn = (text: string) =>
  [...text.matchAll(PHONE)]
    .map(match => digits(match[0]))
    .filter(value => value.length >= 7);
const percentsIn = (text: string) =>
  [...text.matchAll(PERCENT)].map(match => plainNumber(match[1]));

const amountsIn = (text: string) =>
  [...text.matchAll(MONEY)].map(match =>
    plainNumber(match.slice(1).find(Boolean) ?? '')
  );

const durationsIn = (text: string) =>
  [...text.matchAll(DURATION)].flatMap(([, from, value, unit]) => {
    const name = UNITS.find(([pattern]) => pattern.test(unit))?.[1];
    const amount = NUMBER_WORDS[value.toLowerCase()] ?? plainNumber(value);
    return [from, amount]
      .filter(item => item !== undefined)
      .map(item => `${item} ${name}`);
  });

/** Dates as "month-day", so a deadline is not just any published number. */
const datesIn = (text: string) => [
  ...MONTHS.flatMap((pattern, month) =>
    [...text.matchAll(pattern)].map(
      match => `${month + 1}-${Number(match[1] ?? match[2])}`
    )
  ),
  ...[...text.matchAll(ISO_DATE)].map(
    ([, month, day]) => `${Number(month)}-${Number(day)}`
  ),
];

const clockTimesIn = (text: string) =>
  [...text.matchAll(CLOCK)].map(
    ([, hour, minute = '00', half, part]) =>
      `${Number(hour)}:${minute}${half?.toLowerCase() ?? (part.toLowerCase() === 'umaga' ? 'a' : 'p')}`
  );

/** Weekday numbers named in the text, including those inside "Mon to Thu". */
function weekdaysIn(text: string): Set<number> {
  const found = new Set<number>();
  WEEKDAYS.forEach((pattern, day) => pattern.test(text) && found.add(day));
  const names = WEEKDAYS.map(pattern => pattern.source.slice(5, -3)).join('|');
  const range = new RegExp(
    String.raw`\b(${names})\s?(?:-|–|to|through|hanggang)\s?(${names})\b`,
    'gi'
  );
  for (const [, from, to] of text.matchAll(range)) {
    const start = WEEKDAYS.findIndex(pattern => pattern.test(from));
    const end = WEEKDAYS.findIndex(pattern => pattern.test(to));
    for (let day = start; day <= end; day += 1) found.add(day);
  }
  return found;
}

export type Verifier = Readonly<{
  /**
   * The line without unsupported sentences, or '' when none survive. A line
   * without its own citation is held to `cited`, the one its list ends with.
   */
  check: (line: string, cited?: readonly number[]) => string;
  removedCount: () => number;
}>;

export const citationsIn = (text: string) =>
  [...text.matchAll(/\[(\d+(?:\s*,\s*\d+)*)\]/g)].flatMap(([, list]) =>
    list.split(',').map(Number)
  );

const numbersIn = (text: string) => (text.match(NUMBER) ?? []).map(plainNumber);

/** True when each mention sits next to a negation: "not 500", "500 is not". */
function isEachDenied(
  sentence: string,
  mentions: (word: string) => boolean
): boolean {
  const clauses = sentence.split(/[,;:](?=\s)|\s[–—-]\s/);
  return clauses.every(clause => {
    const list = clause.split(/\s+/).filter(Boolean);
    return list.every(
      (word, at) =>
        !mentions(word) ||
        NEGATION.test(list.slice(Math.max(0, at - 4), at).join(' ')) ||
        NOT_STATED.test(list.slice(0, at).join(' ')) ||
        NEGATION.test(list.slice(at + 1, at + 3).join(' '))
    );
  });
}

type ListItem = { label: Set<string>; siblings: Set<string>[]; body: string };

/**
 * Entries of "- label: value" lists, where only the label says whose value it
 * is. Each label keeps just the words that tell it apart from the others.
 */
function listItemsIn(record: string): ListItem[] {
  const items = [...record.matchAll(/^- ([^:\n]+): (.+)$/gm)];
  const all = items.map(([, label]) => new Set(words(label)));
  const labels = all.map(
    label =>
      new Set([...label].filter(word => !all.every(item => item.has(word))))
  );
  return items.map(([, , body], index) => ({
    label: labels[index],
    siblings: labels.filter((_, other) => other !== index),
    body,
  }));
}

function readEvidence(text: string, records: readonly string[]) {
  // A cap is not the price: "subject to the cap of PHP 5,000.00".
  const caps = new Set(
    [
      ...text.matchAll(/\b(?:cap|maximum|limit) of (?:₱|php) ?([\d,.]*\d)/gi),
    ].map(match => plainNumber(match[1]))
  );
  const priced = text.replace(
    /\b(?:cap|maximum|limit) of (?:₱|php) ?[\d,.]*\d/gi,
    ' '
  );
  // "7 working days and 1 hour": the hour alone would understate the wait.
  const partial = new Map<string, string>();
  const whole = new Set<string>();
  for (const line of text.split('\n')) {
    let first = '';
    let end = -1;
    for (const match of line.matchAll(DURATION)) {
      const [item] = durationsIn(match[0]).slice(-1);
      const joined =
        end >= 0 && /^(?:,|,? and)? ?$/.test(line.slice(end, match.index));
      if (joined) partial.set(item, first);
      else {
        first = item;
        whole.add(item);
      }
      end = match.index + match[0].length;
    }
  }
  for (const item of whole) partial.delete(item);
  return {
    lower: text.toLowerCase(),
    numbers: new Set([...numbersIn(text), '911']),
    amounts: new Set([
      ...amountsIn(priced),
      // Some fee lines give a bare figure ("Fee: 50.00 per copy").
      ...priced
        .split('\n')
        .filter(line => /^\W*fees?\b/i.test(line))
        .flatMap(numbersIn),
    ]),
    caps,
    durations: new Set(durationsIn(text)),
    partial,
    percents: new Set(percentsIn(text)),
    clockTimes: new Set(clockTimesIn(text)),
    dates: new Set(datesIn(text)),
    weekdays: weekdaysIn(text),
    phones: [...text.matchAll(PHONE)].map(match => digits(match[0])),
    isFree: PUBLISHED_FREE.test(text),
    lists: records.map(listItemsIn),
  };
}

type Evidence = ReturnType<typeof readEvidence>;

/** False when a list's figure is given under another entry's label. */
function isUnderItsLabel(sentence: string, evidence: Evidence): boolean {
  const said = new Set(words(sentence));
  const score = (label: Set<string>) =>
    [...label].filter(word => said.has(word)).length;
  return evidence.lists.every(items => {
    for (const [read, same] of [
      [phonesIn, (a: string, b: string) => a.endsWith(b) || b.endsWith(a)],
      [amountsIn, (a: string, b: string) => a === b],
    ] as const) {
      const claimed = read(sentence);
      // Several figures in one sentence cannot be tied to one label.
      if (claimed.length !== 1) continue;
      const owners = items.filter(item =>
        read(item.body).some(value => same(value, claimed[0]))
      );
      if (
        owners.length > 0 &&
        owners.every(owner =>
          owner.siblings.some(label => score(label) > score(owner.label))
        )
      ) {
        return false;
      }
    }
    return true;
  });
}

/** `records` in citation order, as the model saw them; `shared` backs any. */
export function createVerifier(
  records: readonly string[],
  question: string,
  shared = ''
): Verifier {
  const asked = new Set(numbersIn(question));
  const askedWeekdays = weekdaysIn(question);
  const read = new Map<string, Evidence>();
  let removed = 0;

  function evidenceFor(cited: readonly number[]): Evidence {
    const numbers = cited.filter(n => n >= 1 && n <= records.length);
    const key = [...new Set(numbers)].sort().join();
    let evidence = read.get(key);
    if (!evidence) {
      const used = key ? numbers.map(n => records[n - 1]) : records;
      evidence = readEvidence([...used, shared].join('\n'), used);
      read.set(key, evidence);
    }
    return evidence;
  }

  const isPublishedPhone = (value: string, { phones }: Evidence) => {
    const typed = digits(value);
    return phones.some(
      phone =>
        phone === typed ||
        // The City's area code may be added or left out.
        `045${phone}` === typed ||
        phone === `045${typed}`
    );
  };

  function isSupported(original: string, evidence: Evidence): boolean {
    if (hasProfanity(original)) return false;
    if (FALSE_ACTION.test(original) || PROMPT_LEAK.test(original)) return false;
    const sentence = original
      .replace(/\*\*/g, '')
      .replace(/\+63[\s.-]?\(?0?/g, '0');
    // A figure from the question may only be repeated to deny it.
    const isDenied = (value: string) =>
      asked.has(value) &&
      isEachDenied(sentence, word => numbersIn(word).includes(value));

    for (const pattern of [EMAIL, WEB]) {
      for (const [found] of sentence.matchAll(pattern)) {
        if (!evidence.lower.includes(found.toLowerCase())) return false;
      }
    }
    const isCap = CAP.test(sentence);
    if (
      !amountsIn(sentence).every(
        v =>
          evidence.amounts.has(v) ||
          (isCap && evidence.caps.has(v)) ||
          isDenied(v)
      )
    ) {
      return false;
    }
    for (const [found] of sentence.matchAll(SPELLED_MONEY)) {
      if (!evidence.lower.includes(found.toLowerCase())) return false;
    }
    if (!percentsIn(sentence).every(v => evidence.percents.has(v))) {
      return false;
    }
    const claims = sentence.replace(DENIED_FREE, '');
    if (FREE.test(claims) && !evidence.isFree) return false;
    const durations = durationsIn(sentence);
    if (
      !durations.every(item => {
        const first = evidence.partial.get(item);
        return (
          evidence.durations.has(item) &&
          (first === undefined || durations.includes(first))
        );
      })
    ) {
      return false;
    }
    if (!clockTimesIn(sentence).every(item => evidence.clockTimes.has(item))) {
      return false;
    }
    if (!datesIn(sentence).every(item => evidence.dates.has(item))) {
      return false;
    }
    for (const day of weekdaysIn(sentence)) {
      if (evidence.weekdays.has(day)) continue;
      if (!askedWeekdays.has(day)) return false;
      if (
        !NOT_OPEN.test(sentence) &&
        !isEachDenied(sentence, word => WEEKDAYS[day].test(word))
      ) {
        return false;
      }
    }
    if (!isUnderItsLabel(sentence, evidence)) return false;
    let rest = sentence;
    for (const [found] of sentence.matchAll(PHONE)) {
      if (digits(found).length < 7) continue;
      if (/^(?:19|20)\d{2}[\s.-](?:19|20)\d{2}$/.test(found)) continue;
      // Reference numbers ("2025-01-00702") share the shape of a phone number.
      if (
        !isPublishedPhone(found, evidence) &&
        !evidence.lower.includes(found)
      ) {
        return false;
      }
      rest = rest.replace(found, ' ');
    }
    return numbersIn(rest).every(
      value =>
        Number(value) <= 12 || evidence.numbers.has(value) || isDenied(value)
    );
  }

  return {
    removedCount: () => removed,
    check(line, cited = []) {
      const text = line
        .replace(/[\u2010\u2011]/g, '-')
        .replace(/[\u00a0\u202f]/g, ' ')
        .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(/<[^>]*>/g, match => (PROMPT_LEAK.test(match) ? match : ''))
        .replace(/^#{1,6}\s+/, '')
        .replace(/\[(\d+(?:\s*,\s*\d+)*)\]/g, (_, list: string) =>
          list
            .split(',')
            .map(Number)
            .filter(value => value >= 1 && value <= records.length)
            .map(value => `[${value}]`)
            .join('')
        );
      const prefix = /^\s*(?:[-*•]|\d+\.)\s+/.exec(text)?.[0] ?? '';
      const own = citationsIn(text);
      const kept = text
        .slice(prefix.length)
        // A citation may follow the full stop: "It costs PHP 5. [1]"
        .split(/(?<=[.!?](?:\s?\[\d+\])*)\s+(?=[\p{Lu}*"])/u)
        .filter(sentence => {
          const near = citationsIn(sentence);
          const evidence = evidenceFor(
            near.length > 0 ? near : own.length > 0 ? own : cited
          );
          if (isSupported(sentence.replace(/\[\d+\]/g, ''), evidence)) {
            return true;
          }
          removed += 1;
          return false;
        })
        .join(' ');
      return kept.trim() ? prefix.replace(/[*•]/, '-') + kept : '';
    },
  };
}
