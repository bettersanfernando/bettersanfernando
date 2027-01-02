import type { Project } from '../data/civic/projects';
import type { Service } from '../data/civic/services';
import type { CityOffice } from '../data/civic/government';
import type { PageT } from '../i18n/page-t';

// The brand is appended only while the whole title stays short enough to show;
// Google adds the site name to results itself. It never shortens the name.
const BRANDED_TITLE_LIMIT = 70;
/** Longest name used in a title; anything longer is cut at a word. */
export const NAME_LIMIT = 120;
export const BRAND_SUFFIX = ' | BetterSanFernando';
export const HOME_TITLE =
  'BetterSanFernando — Civic Information for San Fernando, Pampanga';
export const HOME_TITLE_FIL =
  'BetterSanFernando — Impormasyong Pampubliko sa San Fernando';

export function finalDetailTitle(title: string): string {
  return title.length + BRAND_SUFFIX.length <= BRANDED_TITLE_LIMIT
    ? title + BRAND_SUFFIX
    : title;
}

/** Adds the city, which also tells this San Fernando from the one in La Union. */
export function inCity(name: string, t: PageT): string {
  return /San Fernando,? Pampanga/.test(name)
    ? name
    : t('{{name}} in San Fernando, Pampanga', { name });
}

const shorten = (name: string) =>
  name.length <= NAME_LIMIT
    ? name
    : `${name.slice(0, NAME_LIMIT - 1).replace(/[\s,;(/-]+\S*$/, '')}…`;

export function projectSeoTitle(
  project: Project,
  projects: readonly Project[],
  t: PageT
): string {
  const name = shorten(project.project_name);
  const twins = projects.filter(
    candidate =>
      candidate.id !== project.id &&
      candidate.project_name === project.project_name
  );
  if (twins.length === 0) return inCity(name, t);
  const sameYear = twins.filter(twin => twin.year === project.year);
  const detail = [
    project.year,
    sameYear.length > 0 && project.contractor,
    // Same name, year and contractor: only the contract number tells them apart.
    sameYear.some(twin => twin.contractor === project.contractor) &&
      project.identifiers.contract_number,
  ]
    .filter(Boolean)
    .join(', ');
  return inCity(`${name} (${detail})`, t);
}

// Everyday short forms of the official Citizen's Charter names, for titles only
// (the H1 keeps the official name). Each rule may only use words found in the
// record itself; smoke-title-policy.ts checks that.
const NAME_RULES: ReadonlyArray<readonly [RegExp, string]> = [
  // Vague on their own: say what the record is about.
  [/^Certified True Copy$/, 'Certified True Copy of Business Record'],
  [/^Availing of (Transfer of Ownership)$/, '$1 (Tax Declaration)'],
  [/^(Request for Medical Assistance)$/, '$1 (Events and Activities)'],
  [
    /^Request Data \(for Thesis Purposes\)$/,
    'Disaster Data Request (for Thesis Purposes)',
  ],
  [/^Patient In-Labor$/, 'Patient In-Labor (Birthing Stations)'],
  [/^Availment of Medicines$/, 'Medicines (Central Pharmacy)'],
  [/^New Service Application$/, 'New Water Service Connection Application'],
  [/^Change of Account Name$/, 'Change of Water Service Account Name'],
  [/^Senior Citizen Discount$/, 'Senior Citizen Discount on Water Consumption'],
  [/^Various MAINTENANCE Services$/, 'Water Service Maintenance'],
  [
    /^(Reconnection) of Accounts Disconnected (Within|After) Twenty-Four \(24\) Hours$/,
    'Water Service $1 ($2 24 Hours)',
  ],
  [
    /^Processing of Complaints.*Territorial Jurisdiction.*$/,
    'Territorial Jurisdiction Complaints and Issues',
  ],
  [
    /^Request for IPM\/INM\/Crop Production\/IEC$/,
    'Crop Production and Pest Management Assistance',
  ],
  [
    /^Securing Community Tax Certificate - Individual$/,
    'Community Tax Certificate (Cedula) for Individuals',
  ],
  // Families whose names differ only at the end, past where results cut off.
  [
    /^Issuance of Solo Parent Identification Card for New Applicants \(Circumstances: (.+)\)$/,
    'Solo Parent ID ($1)',
  ],
  [
    /^Issuance of Solo Parent Identification Card for Applicants' Renewal$/,
    'Solo Parent ID Renewal',
  ],
  [
    /^Issuance of Solo Parent Identification Card \(Replace (.+) ID\)$/,
    'Solo Parent ID Replacement ($1)',
  ],
  [
    /^Issuance of Person with Disability Identification Card and Purchase Booklets \(Replace (.+) ID\)$/,
    'PWD ID and Purchase Booklets Replacement ($1)',
  ],
  [
    /^Issuance of Person with Disability Identification Card and Purchase Booklets for (.+)$/,
    'PWD ID and Purchase Booklets ($1)',
  ],
  [
    /^Issuance of (Certificate of Transfer) \(PWD ID Records\)$/,
    'PWD ID Transfer to Another City ($1)',
  ],
  [
    /^Acceptance of (Certificate of Transfer) \(PWD ID Records\)$/,
    'PWD ID Transfer from Another City ($1)',
  ],
  [
    /^(Petition for Correction of Clerical Error) .+$/,
    '$1, First Name, Sex, or Day and Month of Birth',
  ],
  [
    /^Applying for the Replacement of the Lost Senior Citizen’s Card$/,
    'Lost Senior Citizen’s Card Replacement',
  ],
  [/^Applying for a New (Senior Citizen’s Card \(ID\))$/, 'New $1'],
  [
    /^Payment of Real Property Tax or Amilyar$/,
    'Real Property Tax (Amilyar) Payment',
  ],
  [/^(Registration of Adoption) \(Under RA 11642.*\)$/, '$1 (RA 11642)'],
  [
    /^Request for (Meat Inspection Certificate) \(MIC\) and\/or .* – (City Slaughterhouse)$/,
    '$1 (MIC/NMMPIC) – $2',
  ],
  [
    /^Request for Vegetable Seeds and Request for Vegetable and (Fruit-Bearing Seedlings)$/,
    'Request for Vegetable Seeds, Vegetable and $1',
  ],
  [
    /^Issuance of (Medical Certificate) \(for (Pre-Hemodialysis) .* The (Fernandino Dialysis Center)\)$/,
    '$1 ($2, $3)',
  ],
  [
    /^Issuance of (Medical Certificate) \(.*\((TUPAD)\) - (Senior Citizens)\)$/,
    '$1 ($2 – $3)',
  ],
  // Everything else: drop the filler verb the name starts with.
  [
    /^(?:Issuance|Availment|Securing) of (?:the )?|^Securing |^Applying for an? |^Requesting /,
    '',
  ],
  [/\((?:for|For) /, '('],
  [/ \/(?=\S)|(?<=\S)\/ /, '/'],
];

const MINOR_WORDS = /^(?:a|and|for|in|of|on|or|the|to|with)$/;

/** Some Charter entries are typed in capitals; same words, normal case. */
export const unshout = (name: string) =>
  name === name.toUpperCase()
    ? name
        .toLowerCase()
        .replace(/[\p{L}’']+/gu, (word, index: number) =>
          index > 0 && MINOR_WORDS.test(word)
            ? word
            : word.charAt(0).toUpperCase() + word.slice(1)
        )
    : name;

export function serviceDisplayName(
  service: Service,
  services: readonly Service[]
): string {
  const name = NAME_RULES.reduce(
    (current, [pattern, replacement]) => current.replace(pattern, replacement),
    unshout(service.title)
  );
  // The Charter lists one procedure twice; nothing else tells them apart.
  const isRepeat =
    services.find(candidate => candidate.title === service.title)?.id !==
    service.id;
  return shorten(isRepeat ? `${name}, Second Charter Entry` : name);
}

export function serviceSeoTitle(
  service: Service,
  services: readonly Service[],
  t: PageT
): string {
  const name = serviceDisplayName(service, services);
  // City College services ("Admission", "Dental Services") are for its students.
  return service.office.acronym === 'CCSFP'
    ? t('{{name}} at {{office}}', { name, office: service.office.name })
    : inCity(name, t);
}

export function officeSeoTitle(office: CityOffice, t: PageT): string {
  // "City Tourism Office / City Tourism and Investment Promotion Office":
  // the directory joins current and former names with a spaced slash.
  return inCity(office.office_name.split(/ \/ (?=City )/)[0], t);
}
