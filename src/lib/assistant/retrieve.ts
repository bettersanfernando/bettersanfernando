import { getBarangays } from '../../data/civic/demographics.ts';
import {
  getFinanceReportById,
  getFinanceReports,
  type FinanceReport,
} from '../../data/civic/finance.ts';
import { searchCivicCandidates } from '../../data/civic/search.ts';
import { CONCEPTS, SOLO_NEW, type Concept } from './concepts.ts';
import {
  getAssistantRecord,
  projectListId,
  type AssistantRecord,
} from './records.ts';
import { sameWord, words } from './text.ts';

export type Retrieval = Readonly<{
  /** Full records first, most relevant first. */
  records: readonly AssistantRecord[];
  /** How many of `records` are main answers (the rest are related). */
  primary: number;
  notes: readonly string[];
  /** Asks about a fee, requirement, etc. without saying of what. */
  missingSubject: boolean;
  /** The words that name what was asked, for a site-search link. */
  subject: string;
  /** A different San Fernando, such as the one in La Union. */
  otherSanFernando: string | null;
}>;

// Words that ask *what about* a subject without naming one.
const FACETS = new Set(
  `requirements requirement reqs kailangan kelangan fee fees bayad magkano
  presyo price cost much hours oras schedule sked open bukas sarado close
  address location lugar saan san where nasaan steps process proseso paano pano
  how long gaano katagal tagal days araw online form forms contact number numero
  phone email website link documents dokumento papeles dadalhin dalhin libre free
  yan yang yon nyan niyan diyan dyan time times opening opens what about naman lang nga po ba yung ung yun ito iyon that this it one ones
  the and for me my i you pwede can need get kumuha kuha kukuha apply mag
  application requirment requirments anu ano anong ilan ilang who sino when
  kailan kelan which alin more details info information help tulong doon dun
  dito meron may there is are do does of to in on at a an ng sa ang mga ko ako
  na pa rin din at o or po opo yes oo ok okay please pls paki pakisabi sabihin
  tell give show list lahat all any some city office offices government san
  fernando pampanga csfp lungsod siyudad pila long will would could should
  first una next then tapos kung if pag kapag`.split(/\s+/)
);

const PROJECT_WORDS =
  /\b(projects?|proyekto|proyekt|infrastructure|ginagawa|pinapagawa|ipinapagawa|construction|kontrata|contracts?|contractor|bidding|bid|flood control|lined canal)\b/;
const PROJECT_TYPES: readonly [RegExp, string][] = [
  [/\b(roads?|kalsada|kalye|daan|concreting)\b/, 'ROAD'],
  [/\b(drainage|kanal|imburnal)\b/, 'DRAINAGE'],
  [/\b(bridges?|tulay)\b/, 'BRIDGE'],
  [/\b(flood|flooding|baha)\b/, 'WATERWAY_WORKS'],
  [/\b(parks?|playground)\b/, 'PARK_RECREATION'],
];

// Common in questions about projects in general, so not part of a name.
const GENERIC_PROJECT_WORDS = new Set(
  `happening ongoing current currently new latest recent road roads kalsada
  kalye daan drainage bridge tulay park flood baha amount budget status year
  finished tapos natapos barangay city company winner nanalo won gumagawa
  contractor completed planned 2020 2021 2022 2023 2024 2025 2026`.split(/\s+/)
);

const LEGISLATION_WORDS =
  /\b(ordinances?|ordinansa|resolutions?|resolusyon|executive orders?|batas lungsod)\b/;

// How residents name a fund or statement, by its fund or report type.
const FINANCE_TYPES: readonly [
  RegExp,
  FinanceReport['fund_type'] | FinanceReport['report_type'],
][] = [
  [/\b(special education fund|sef)\b/, 'special_education_fund'],
  [/\btrust funds?\b/, 'trust_fund'],
  [
    /\b(national tax allotment|nta|internal revenue allotment|20 (?:percent )?development fund)\b/,
    '20_percent_nta_ira',
  ],
  [
    /\b(ldrrmf|calamity fund|disaster (?:risk reduction (?:and )?(?:management )?)?fund)\b/,
    'ldrrmf',
  ],
  [/\bcash flows?\b/, 'statement_of_cash_flows'],
  [/\bcash advances?\b/, 'unliquidated_cash_advances'],
  [
    /\b(indebtedness|(?:city|government) (?:debts?|loans?)|(?:debts?|loans?|utang) (?:of|ng) (?:the )?(?:city|lungsod|siyudad))\b/,
    'citywide_debt',
  ],
  [
    /\b(receipts and expenditures?|(?:city|lungsod|siyudad)(?: government)? (?:spend|spent|spending|expenditures?|revenues?|income)|(?:gastos|ginastos|nagastos|kita|revenues?|expenditures?|spending) (?:of|ng) (?:the )?(?:city|lungsod|siyudad))\b/,
    'statement_of_receipts_and_expenditures',
  ],
];
const QUARTERS: readonly RegExp[] = [
  /\b(?:q1|1q|(?:first|1st|unang) quarter)\b/,
  /\b(?:q2|2q|(?:second|2nd|ikalawang) quarter)\b/,
  /\b(?:q3|3q|(?:third|3rd|ikatlong) quarter)\b/,
  /\b(?:q4|4q|(?:fourth|4th|ikaapat na) quarter)\b/,
];

const PERIOD_WORD =
  /^(?:20[12]\d|q[1-4]|[1-4]q|quarter|[1-4](?:st|nd|rd|th)|second|third|fourth|unang|ikalawang|ikatlong|ikaapat)$/;

/** The reports asked for, or the latest one when that period is missing. */
function findFinanceReports(
  text: string,
  isBudget: boolean,
  earlier?: FinanceReport
): { ids: string[]; missing: string[] } {
  const years = [...text.matchAll(/\b20[12]\d\b/g)].map(Number);
  const quarters = QUARTERS.flatMap((pattern, index) =>
    pattern.test(text) ? index + 1 : []
  );
  const named =
    FINANCE_TYPES.find(([pattern]) => pattern.test(text))?.[1] ??
    (isBudget ? 'annual_budget' : undefined) ??
    (/\bgeneral fund\b/.test(text) ? 'general_fund' : undefined);
  // "how about Q2?" after a finance answer asks about the same kind of report.
  const followed =
    !named && years.length + quarters.length > 0 ? earlier : undefined;
  const reports = getFinanceReports()
    .filter(report =>
      followed
        ? report.report_type === followed.report_type
        : report.fund_type === named || report.report_type === named
    )
    .sort((a, b) => b.period_end.localeCompare(a.period_end));
  if (reports.length === 0) return { ids: [], missing: [] };

  const ids = new Set<string>();
  const missing: string[] = [];
  const askedYears = years.length > 0 ? years : [followed?.reporting_year];
  const askedQuarters =
    quarters.length > 0 ? quarters : [followed?.quarter ?? undefined];
  for (const year of askedYears) {
    for (const quarter of askedQuarters) {
      const match = reports.find(
        report =>
          (!year || report.reporting_year === year) &&
          (!quarter || report.quarter === quarter)
      );
      if (!match) {
        missing.push(
          [quarter && `Q${quarter}`, year].filter(Boolean).join(' ')
        );
      }
      ids.add(`finance:${(match ?? reports[0]).id}`);
    }
  }
  return { ids: [...ids].slice(0, 4), missing };
}

const OTHER_SAN_FERNANDO =
  /\bsan fernando(?: city)?(?: in| sa| ng)? (la union|cebu|bukidnon|romblon|camarines sur|masbate|airport|valley|california|trinidad)\b/;
const OTHER_CITY =
  /\b(?:in|sa|ng|at|of|from) (angeles(?: city)?|mabalacat|manila|quezon city|makati|cebu|davao|tarlac|olongapo|guagua|bacolor|mexico pampanga|apalit|la union)\b/;

type Barangay = ReturnType<typeof getBarangays>[number];

const BARANGAY_SPELLINGS: Record<string, string> = {
  sto: 'santo',
  sta: 'santa',
  st: 'santo',
  snto: 'santo',
  pulungbulu: 'pulung bulu',
  quebiawan: 'quebiauan',
  kebiawan: 'quebiauan',
  kebiauan: 'quebiauan',
  telebastagan: 'telabastagan',
  brgy: 'barangay',
  bgy: 'barangay',
  brngy: 'barangay',
  baranggay: 'barangay',
  barangy: 'barangay',
};

const expandSpelling = (tokens: readonly string[]) =>
  tokens.flatMap(token => (BARANGAY_SPELLINGS[token] ?? token).split(' '));

const barangayNames = getBarangays().map(barangay => ({
  barangay,
  name: words(barangay.name),
}));

function findBarangays(tokens: readonly string[]): Barangay[] {
  const found: { barangay: Barangay; at: number; exact: boolean }[] = [];
  for (const { barangay, name } of barangayNames) {
    for (let at = 0; at + name.length <= tokens.length; at++) {
      const slice = tokens.slice(at, at + name.length);
      if (!slice.every((token, index) => sameWord(token, name[index])))
        continue;
      found.push({
        barangay,
        at,
        exact: slice.every((token, index) => token === name[index]),
      });
      break;
    }
  }
  // A typo that is close to two names ("malpitic"/"malino") keeps the exact one.
  return found
    .filter(
      item =>
        item.exact || !found.some(other => other.exact && other.at === item.at)
    )
    .slice(0, 3)
    .map(item => item.barangay);
}

const NOT_A_BARANGAY_NAME = new Set(
  `hall captain kapitan clearance certificate certification health officials
  official secretary contact contacts list ng sa ang ba po is in of residency
  indigency tanod id number chairman kagawad office here namin natin ko mo yan
  ito what which na at and or are the has have with where near projects project
  population level do does may meron permit ninyo nyo`.split(/\s+/)
);

/** "barangay Mabini" when no such barangay exists here. */
function findUnknownBarangay(tokens: readonly string[]): string | null {
  const at = tokens.indexOf('barangay');
  const next = tokens[at + 1];
  if (at < 0 || !next || next.length < 4 || NOT_A_BARANGAY_NAME.has(next)) {
    return null;
  }
  return next.charAt(0).toUpperCase() + next.slice(1);
}

function matchesTerm(term: string, tokens: readonly string[]) {
  return term
    .split(' ')
    .every(word => tokens.some(token => sameWord(token, word)));
}

function matchConcepts(tokens: readonly string[], among = tokens): Concept[] {
  const said = ` ${tokens.join(' ')} `;
  const matched = CONCEPTS.filter(({ terms, phrases }) =>
    phrases
      ? terms.some(term => matchesTerm(term, tokens)) &&
        phrases.some(
          phrase =>
            said.includes(` ${phrase} `) &&
            phrase.split(' ').some(word => among.includes(word))
        )
      : terms.some(
          term =>
            matchesTerm(term, tokens) &&
            term
              .split(' ')
              .some(word => among.some(token => sameWord(token, word)))
        )
  );
  // "renew business permit" matches renewal and the general entry; when a more
  // specific entry's main record is already part of a later one, keep it only.
  return matched.filter(
    (concept, index) =>
      !matched
        .slice(0, index)
        .some(earlier => concept.records.includes(earlier.records[0]))
  );
}

/** Records whose own words cover most of the question's subject words. */
function findByKeywords(subject: readonly string[], kind = /^/): string[] {
  const needed = Math.max(1, Math.ceil(subject.length * 0.6));
  return searchCivicCandidates(subject.join(' '), 60)
    .filter(
      ({ id, terms }) =>
        kind.test(id) &&
        subject.filter(token => terms.some(term => sameWord(token, term)))
          .length >= needed
    )
    .map(({ id }) => id);
}

const MAX_CONCEPTS = 3;
const MAX_RECORDS = 6;

export function retrieve(
  message: string,
  previous: { question?: string; recordIds?: readonly string[] } = {}
): Retrieval {
  const tokens = expandSpelling(words(message));
  const text = tokens.join(' ');
  const notes: string[] = [];
  const primary = new Set<string>();
  const related = new Set<string>();

  const otherSanFernando = OTHER_SAN_FERNANDO.exec(text)?.[1] ?? null;
  const otherCity = OTHER_CITY.exec(text)?.[1];
  if (otherCity) {
    notes.push(
      `The resident mentioned ${otherCity}. These records cover only the City of San Fernando, Pampanga, so say that about any other place.`
    );
  }

  const subject = tokens.filter(
    token => !FACETS.has(token) && token.length > 1
  );
  const earlierTokens = expandSpelling(words(previous.question ?? ''));
  const hasContext = Boolean(previous.recordIds?.length);
  const isShort = tokens.length <= 8;

  let concepts = matchConcepts(tokens);
  const barangays = findBarangays(tokens);
  let projectText = text;

  if (concepts.length === 0 && hasContext && isShort && subject.length > 0) {
    // "renewal naman?" after a permit question: read both together, but only
    // accept an entry that the new words helped to match.
    concepts = matchConcepts([...earlierTokens, ...tokens], subject);
    if (barangays.length > 0)
      projectText = `${earlierTokens.join(' ')} ${text}`;
  }

  for (const concept of concepts.slice(0, MAX_CONCEPTS)) {
    const [first, ...rest] = concept.records;
    primary.add(first);
    rest.forEach(id => related.add(id));
    if (concept.note) notes.push(concept.note);
  }
  // The circumstance's own record holds everything the shared one does.
  if ([...primary].some(id => id.startsWith(`service:${SOLO_NEW}`)))
    primary.delete('solo-parent-new');

  const type = PROJECT_TYPES.find(([pattern]) =>
    pattern.test(projectText)
  )?.[1];
  const asksProjects =
    PROJECT_WORDS.test(projectText) ||
    (type === 'ROAD' && barangays.length > 0);
  if (asksProjects) {
    const year = /\b(20[12]\d)\b/.exec(text)?.[1];
    const filter = { year: year ? Number(year) : undefined, type };
    if (barangays.length > 0) {
      for (const barangay of barangays) {
        primary.add(projectListId({ ...filter, psgc: barangay.psgc_code }));
      }
    } else if (
      type ||
      year ||
      subject.every(token => PROJECT_WORDS.test(token))
    ) {
      primary.add(projectListId(filter));
    }
  } else {
    barangays.forEach(barangay =>
      (concepts.length === 0 ? primary : related).add(
        `barangay:${barangay.psgc_code}`
      )
    );
  }

  const isBudget = concepts.some(concept => concept.id === 'city-budget');
  if (!asksProjects && concepts.length === Number(isBudget)) {
    const earlier = previous.recordIds?.[0]?.startsWith('finance:')
      ? getFinanceReportById(previous.recordIds[0].slice('finance:'.length))
      : undefined;
    const finance = findFinanceReports(
      text,
      isBudget,
      subject.every(token => PERIOD_WORD.test(token)) ? earlier : undefined
    );
    if (finance.ids.length > 0) {
      primary.clear();
      finance.ids.forEach(id => primary.add(id));
      related.add('page:/transparency/finance');
    }
    if (finance.missing.length > 0) {
      notes.push(
        `No such report for ${finance.missing.join(' or ')} is published here. Say that first, then give the period that the record does cover.`
      );
    }
  }

  const unknown = barangays.length === 0 ? findUnknownBarangay(tokens) : null;
  if (unknown) {
    notes.push(
      `There is no barangay named "${unknown}" among the 35 barangays of the City of San Fernando, Pampanga. Say so and ask which barangay they mean.`
    );
    related.add('city-population');
  }

  const asksLegislation = LEGISLATION_WORDS.test(text);
  if (asksLegislation) {
    const number = /\b(?:19|20)\d\d-\d{2,3}\b/.exec(message)?.[0];
    const found = findByKeywords(
      subject,
      /^(ordinance|resolution|executive-order):/
    ).filter(id => !number || id.includes(number));
    found.slice(0, 3).forEach(id => primary.add(id));
    if (number && found.length === 0) {
      notes.push(
        `No record numbered ${number} is published here. Say that first. Do not describe a different ordinance, resolution or order as that one.`
      );
    }
    if (primary.size === 0) primary.add('page:/legislation');
  }
  const barangayWords = barangays.flatMap(barangay => words(barangay.name));
  const projectName = subject.filter(
    token =>
      !PROJECT_WORDS.test(token) &&
      !GENERIC_PROJECT_WORDS.has(token) &&
      !barangayWords.some(word => sameWord(token, word))
  );
  if (asksProjects && !unknown && projectName.length >= 2) {
    // A named project beats the list of its barangay.
    const named = findByKeywords(
      [...projectName, ...barangayWords],
      /^project:/
    ).slice(0, 2);
    const lists = [...primary];
    primary.clear();
    [...named, ...lists].forEach(id => primary.add(id));
  }
  if (primary.size === 0 && !unknown && subject.length > 0) {
    // One word is too little to pick a project or its paperwork.
    const matches = findByKeywords(
      subject,
      subject.length === 1 && !asksProjects
        ? /^(?!project:|bid-result:|contract:|source:)/
        : undefined
    );
    matches.slice(0, 2).forEach(id => primary.add(id));
    matches.slice(2, 5).forEach(id => related.add(id));
  }

  if (
    primary.size === 0 &&
    related.size === 0 &&
    hasContext &&
    isShort &&
    subject.length === 0
  ) {
    previous.recordIds?.forEach((id, index) =>
      (index === 0 ? primary : related).add(id)
    );
  }

  const main = [...primary].flatMap(id => getAssistantRecord(id) ?? []);
  const others = [...related]
    .filter(id => !primary.has(id))
    .flatMap(id => getAssistantRecord(id) ?? []);
  const seen = new Set<string>();
  const records = [...main, ...others]
    .filter(record => !seen.has(record.id) && seen.add(record.id))
    .slice(0, MAX_RECORDS);

  return {
    records,
    primary: Math.min(main.length, records.length),
    notes,
    missingSubject:
      records.length === 0 && subject.length === 0 && tokens.length > 0,
    otherSanFernando,
    subject: subject.join(' '),
  };
}
