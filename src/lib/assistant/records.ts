import {
  getBarangayByPsgc,
  getBarangays,
  getCityDemographicsSource,
  getCityTotalPopulation,
} from '../../data/civic/demographics.ts';
import {
  getFinanceReportById,
  getObservationsForReport,
  type FinanceReport,
} from '../../data/civic/finance.ts';
import {
  getCityOfficeById,
  getCityOffices,
  type CityOffice,
} from '../../data/civic/government.ts';
import { getBarangayContactGroups } from '../../data/civic/governmentBarangayContacts.ts';
import {
  getGovernmentHotlines,
  getGovernmentHotlinesMetadata,
} from '../../data/civic/governmentHotlines.ts';
import { aggregatePopulationStatistics } from '../../data/civic/populationStatistics.ts';
import {
  getProjectById,
  getProjectEvidence,
  getProjects,
  type Project,
} from '../../data/civic/projects.ts';
import { getSearchDocuments } from '../../data/civic/search.ts';
import {
  getServiceBySlug,
  getServiceHref,
  getServices,
  type Service,
} from '../../data/civic/services.ts';
import { SOLO_NEW } from './concepts.ts';
import { getUtilitiesWaterResources } from '../../data/civic/utilitiesWaterResources.ts';

/** One published record, as shown to the model and cited to the resident. */
export type AssistantRecord = Readonly<{
  id: string;
  title: string;
  href: string;
  /** Facts for the model: the only facts it may state. */
  text: string;
  /** One line, used when the record is only related. */
  summary: string;
  officialUrl?: string;
  lastVerified?: string;
}>;

const clip = (text: string, max: number) =>
  text.length <= max ? text : `${text.slice(0, max).trimEnd()}… (see page)`;

const peso = (amount: number) =>
  `PHP ${amount.toLocaleString('en-PH', { maximumFractionDigits: 2 })}`;

const titleCase = (value: string) =>
  value
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(
      /(^|[\s(/-])([a-z])/g,
      (_, gap, letter) => gap + letter.toUpperCase()
    );

const lines = (...parts: (string | false | null | undefined)[]) =>
  parts.filter(Boolean).join('\n');

function serviceTitle(service: Service) {
  return service.title === service.title.toUpperCase()
    ? titleCase(service.title)
    : service.title;
}

// The per-office service schemas differ in which contact fields they carry.
type ServiceContact = Readonly<{
  address?: string | null;
  phone?: string | null;
  emails?: readonly string[];
  email_use?: string;
}>;

function serviceRecord(service: Service): AssistantRecord {
  const contact: ServiceContact = service.office_contact ?? {};
  // "A 3R picture must also be attached" adds to the item; the item itself is
  // still required from everyone.
  const isAddition = (condition: string | null | undefined) =>
    /\bmust also be\b/i.test(condition ?? '');
  const always = service.requirements.filter(
    item => !item.condition || isAddition(item.condition)
  );
  const conditional = service.requirements.filter(
    item => item.condition && !isAddition(item.condition)
  );
  const title = serviceTitle(service);
  const source = (item: Service['requirements'][number]) =>
    item.where_to_secure ? ` (from: ${item.where_to_secure})` : '';
  const inquiriesOnly =
    'email_use' in contact &&
    contact.email_use === 'INQUIRIES_ONLY_NOT_AN_APPLICATION_CHANNEL';
  const variants = ('variants' in service && service.variants) || [];
  const fee = !service.fee.text
    ? 'Not stated in the published record'
    : /^refer to/i.test(service.fee.text)
      ? `${service.fee.text} The amount is not published on BetterSanFernando.`
      : service.fee.text;
  const time =
    service.processing_time.text ?? 'Not stated in the published record';
  const schedule = service.office_hours?.schedule;

  return {
    id: `service:${service.slug}`,
    title,
    href: getServiceHref(service),
    officialUrl: service.canonical_source.landing_page_url,
    lastVerified: service.last_verified,
    summary: `${title}. Office: ${service.office.name}. Fee: ${clip(fee, 300)}. Processing time: ${clip(time, 260)}.`,
    // Published fields go in whole: a cut list reads to the model as complete.
    text: lines(
      `Service: ${title}`,
      `About: ${service.description}`,
      `Office: ${service.office.name} (${service.office.acronym})`,
      contact.address && `Address: ${contact.address}`,
      contact.phone && `Phone: ${contact.phone}`,
      contact.emails?.[0] &&
        `Email${inquiriesOnly ? ' (inquiries only, not for applying)' : ''}: ${contact.emails[0]}`,
      schedule && /\d/.test(schedule) && `Office hours: ${schedule}`,
      'availability' in service &&
        service.availability &&
        `Available: ${service.availability.status}. ${service.availability.scope}.`,
      ...(
        ('emergency_contacts' in service && service.emergency_contacts) ||
        []
      ).map(
        line => `Emergency number (${line.scope}): ${line.label} ${line.phone}`
      ),
      `Who may apply: ${service.who_may_avail}`,
      `Fee: ${fee}`,
      `Processing time: ${time}`,
      variants.length > 0 &&
        `Depends on the option:\n${variants
          .map(option =>
            'subtype' in option
              ? `- ${option.subtype}: fee ${option.fee}; processing time ${option.processing_time}`
              : `- ${option.label}: ${option.processing_time}${option.note ? `. ${option.note}` : ''}`
          )
          .join('\n')}`,
      `Requirements:`,
      ...always.map(item =>
        item.condition
          ? `- ${item.text}${source(item)}. Extra: ${item.condition}`
          : `- ${item.text}${source(item)}`
      ),
      conditional.length > 0 &&
        `More requirements, each with its condition or instruction first:\n${conditional
          .map(item => `- ${item.condition}: ${item.text}${source(item)}`)
          .join('\n')}`,
      `Steps:`,
      ...service.client_steps.map(
        step => `${step.sequence}. ${step.instruction}`
      ),
      service.public_notes.length > 0 &&
        `Notes: ${service.public_notes.join(' ')}`,
      'topic_limitation_note' in service && service.topic_limitation_note,
      service.freshness_status === 'verify_with_office' &&
        `Warning: this record must be confirmed with the office before applying.`
    ),
  };
}

// The Charter lists twelve near-identical solo parent applications, one per
// circumstance. Residents ask about "the" solo parent ID, so this record holds
// what every circumstance shares and names the circumstances that add more.
function soloParentRecord(): AssistantRecord {
  const variants = getServices().filter(service =>
    service.slug.startsWith(SOLO_NEW)
  );
  const [first] = variants;
  const shared = first.requirements.filter(item =>
    variants.every(variant =>
      variant.requirements.some(other => other.text === item.text)
    )
  );
  const base = serviceRecord({ ...first, requirements: shared } as Service);
  const eligibility = variants.map(
    variant =>
      `- ${/circumstances:?\s*(.+?)\)?$/i.exec(variant.title)?.[1]}: ${variant.who_may_avail}`
  );
  return {
    ...base,
    id: 'solo-parent-new',
    title: 'Solo Parent ID, new applicants',
    href: '/services/social-welfare',
    summary: base.summary.replace(
      serviceTitle(first),
      'Solo Parent ID for new applicants'
    ),
    text: lines(
      'Service: Solo Parent Identification Card for new applicants',
      'The requirements below apply to every circumstance. Each circumstance adds its own proof (for example a death certificate or annulment papers).',
      'Who may apply, by circumstance:',
      ...eligibility,
      ...base.text
        .split('\n')
        .filter(
          line => !/^(Service|About|Who may apply|Processing time):/.test(line)
        ),
      `Processing time: ${first.processing_time.text}`
    ),
  };
}

function officeText(office: CityOffice) {
  const email = office.institutional_email ?? office.operational_email;
  return lines(
    `Office: ${office.office_name}${office.acronym ? ` (${office.acronym})` : ''}`,
    `Address: ${office.physical_address ?? 'not published'}`,
    `Phone: ${office.primary_phone ?? 'not published'}`,
    email && `Email: ${email}`
  );
}

function officeRecord(office: CityOffice): AssistantRecord {
  return {
    id: `office:${office.office_id}`,
    title: office.office_name,
    href: `/government/offices/${office.office_id}`,
    officialUrl: office.official_page_url ?? office.source_urls[0],
    lastVerified: office.last_verified_at,
    summary: officeText(office).replace(/\n/g, '. '),
    text: officeText(office),
  };
}

function healthCentersRecord(): AssistantRecord {
  const centers = getCityOffices().filter(
    office =>
      /rural health unit|rhu/i.test(office.office_name) && office.primary_phone
  );
  const text = lines(
    'Rural Health Units (City health centers) with a published address and phone:',
    ...centers.map(
      center =>
        `- ${center.office_name}: ${center.physical_address}, ${center.primary_phone}`
    )
  );
  return {
    id: 'health-centers',
    title: 'City health centers (RHUs)',
    href: '/government/offices',
    officialUrl: centers[0]?.source_urls[0],
    lastVerified: centers[0]?.last_verified_at,
    summary: text,
    text,
  };
}

function hotlinesRecord(): AssistantRecord {
  const text = lines(
    'Emergency hotlines published for the City of San Fernando, Pampanga:',
    ...getGovernmentHotlines()
      .filter(
        line =>
          line.presentation_group === 'EMERGENCY_NUMBERS' ||
          /police|fire station|cposco/i.test(line.organization)
      )
      .map(line => `- ${line.organization}: ${line.number}`),
    'These numbers come from official listings and were not test-called.'
  );
  return {
    id: 'hotlines',
    title: 'Emergency hotlines',
    href: '/government/hotlines',
    lastVerified: getGovernmentHotlinesMetadata().lastVerified,
    summary: text,
    text,
  };
}

function waterRecord(): AssistantRecord {
  const text = lines(
    ...getUtilitiesWaterResources().map(resource =>
      lines(
        `${resource.title}: ${clip(resource.description, 240)}`,
        resource.url && `Website: ${resource.url}`,
        resource.contact && `Phone: ${resource.contact.phone}`,
        resource.channels &&
          `Phone: ${resource.channels.phone}. Email: ${resource.channels.email}. Walk-in: ${resource.channels.walk_in}`,
        resource.function_note
      )
    )
  );
  return {
    id: 'water-resources',
    title: 'City of San Fernando Water District (CSFWD) contacts',
    href: '/services/utilities-water',
    officialUrl: 'https://csfwd.com.ph/',
    summary: clip(text, 300),
    text,
  };
}

const population = aggregatePopulationStatistics(
  getBarangays(),
  getCityTotalPopulation()
);

function populationRecord(): AssistantRecord {
  const source = getCityDemographicsSource();
  const top = population.rankedBarangays
    .slice(0, 5)
    .map(item => `${item.name} ${item.population.toLocaleString('en-PH')}`)
    .join(', ');
  const text = lines(
    `City of San Fernando, Pampanga population: ${population.totalPopulation.toLocaleString('en-PH')} (${source.referenceYear} census, Philippine Statistics Authority).`,
    `Barangays: ${population.barangayCount}.`,
    `Largest barangays: ${top}.`,
    `Smallest barangay: ${population.smallestBarangay?.name} ${population.smallestBarangay?.population.toLocaleString('en-PH')}.`,
    `All barangays: ${getBarangays()
      .map(item => item.name)
      .join(', ')}.`
  );
  return {
    id: 'city-population',
    title: 'Population and barangays',
    href: '/statistics/population',
    officialUrl: source.url,
    summary: text,
    text,
  };
}

function barangayRecord(psgc: string): AssistantRecord | null {
  const barangay = getBarangayByPsgc(psgc);
  if (!barangay) return null;
  const rank = population.rankedBarangays.find(
    item => item.psgc_code === psgc
  )?.rank;
  const contacts = getBarangayContactGroups().find(
    group => group.barangayPsgc === psgc
  )?.contacts;
  // Only the two public-facing roles; health-team members stay on the page.
  const officials = (contacts ?? [])
    .filter(contact => /punong barangay|secretary/i.test(contact.designation))
    .slice(0, 2)
    .map(contact => {
      const numbers = contact.contact_numbers
        .filter(item => item.status === 'valid')
        .map(item => item.number)
        .join(' or ');
      // A "- label:" line lets verify.ts tell whose number is whose.
      const role = /punong/i.test(contact.designation)
        ? `${contact.designation} (Kapitan, Barangay Captain)`
        : contact.designation;
      return `- ${role}: ${contact.name ?? 'not published'}${numbers ? `, ${numbers}` : ''}`;
    });
  const projects = getProjects().filter(
    project => project.barangay_psgc === psgc
  ).length;
  const text = lines(
    `Barangay ${barangay.name}, City of San Fernando, Pampanga (${barangay.classification}).`,
    `Population: ${barangay.population.toLocaleString('en-PH')} (2024 census), rank ${rank} of 35.`,
    `Published City projects located here: ${projects}.`,
    ...officials,
    officials.length > 0 &&
      'Barangay contacts come from City posts dated 2026-08-29 and may have changed.'
  );
  return {
    id: `barangay:${psgc}`,
    title: `Barangay ${barangay.name}`,
    href: `/barangays?q=${encodeURIComponent(barangay.name)}`,
    summary: text,
    text,
  };
}

const PROJECT_STATUS: Record<Project['lifecycle_status'], string> = {
  PLANNED: 'planned',
  PROCUREMENT: 'in procurement',
  AWARDED: 'awarded to a contractor',
  CONTRACTED: 'under contract',
  IMPLEMENTATION_REPORTED: 'implementation reported',
};

function projectAmount(project: Project) {
  if (project.contract_amount !== null)
    return `contract amount ${peso(project.contract_amount)}`;
  if (project.winning_bid_amount !== null)
    return `winning bid ${peso(project.winning_bid_amount)}`;
  if (project.approved_budget_abc !== null)
    return `approved budget ${peso(project.approved_budget_abc)}`;
  return 'amount not published';
}

const PROJECT_LIMIT = 8;

/** `projects:<psgc or all>:<year or all>:<type or all>` */
export function projectListId(filter: {
  psgc?: string;
  year?: number;
  type?: string;
}) {
  return `projects:${filter.psgc ?? 'all'}:${filter.year ?? 'all'}:${filter.type ?? 'all'}`;
}

function projectListRecord(id: string): AssistantRecord | null {
  const match = /^projects:(all|\d{10}):(all|\d{4}):(all|[A-Z_]+)$/.exec(id);
  if (!match) return null;
  const [, psgc, year, type] = match;
  const barangay = psgc === 'all' ? null : getBarangayByPsgc(psgc);
  if (psgc !== 'all' && !barangay) return null;
  // The type is shown to the model and in the source title.
  if (type !== 'all' && !getProjects().some(p => p.project_type === type)) {
    return null;
  }
  const projects = getProjects()
    .filter(
      project =>
        (psgc === 'all' || project.barangay_psgc === psgc) &&
        (year === 'all' || project.year === Number(year)) &&
        (type === 'all' || project.project_type === type)
    )
    .sort((a, b) => b.year - a.year);
  const scope = [
    type !== 'all' && titleCase(type).toLowerCase(),
    'projects',
    barangay && `in Barangay ${barangay.name}`,
    year !== 'all' && `from ${year}`,
  ]
    .filter(Boolean)
    .join(' ');
  const query = barangay ? `?q=${encodeURIComponent(barangay.name)}` : '';
  const text = lines(
    `Published City ${scope}: ${projects.length} on record.`,
    projects.length > PROJECT_LIMIT && `Most recent ${PROJECT_LIMIT}:`,
    ...projects
      .slice(0, PROJECT_LIMIT)
      .map(
        project =>
          `- ${project.project_name} (${project.year}): ${PROJECT_STATUS[project.lifecycle_status]}; ${projectAmount(project)}`
      ),
    'Status is the latest one documented, not proof that work is ongoing or finished. This is a partial collection, so other projects may exist.'
  );
  return {
    id,
    title: `City ${scope}`,
    href: `/projects/city-projects${query}`,
    lastVerified: projects[0]?.status_as_of,
    summary: clip(text, 300),
    text,
  };
}

function projectRecord(project: Project): AssistantRecord {
  const text = lines(
    `Project: ${project.project_name}`,
    `Barangay: ${project.barangay ?? 'not stated'}. Year: ${project.year}.`,
    `Latest documented status: ${PROJECT_STATUS[project.lifecycle_status]} (as of ${project.status_as_of}).`,
    project.approved_budget_abc !== null &&
      `Approved budget for the contract: ${peso(project.approved_budget_abc)}`,
    project.winning_bid_amount !== null &&
      `Winning bid: ${peso(project.winning_bid_amount)}`,
    project.contract_amount !== null &&
      `Contract amount: ${peso(project.contract_amount)}`,
    project.contractor && `Contractor: ${project.contractor}`,
    project.funding_source && `Funding: ${project.funding_source}`,
    project.contract_end_date &&
      `Contract end date: ${project.contract_end_date}`,
    'Status is not proof that work is ongoing or finished.'
  );
  return {
    id: `project:${project.id}`,
    title: project.project_name,
    href: `/projects/${project.id}`,
    officialUrl: getProjectEvidence(project.id)[0]?.page_url ?? undefined,
    lastVerified: project.status_as_of,
    summary: `${project.project_name} (${project.year}): ${PROJECT_STATUS[project.lifecycle_status]}; ${projectAmount(project)}`,
    text,
  };
}

const longDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', {
    dateStyle: 'long',
    timeZone: 'UTC',
  });

/** "Q3 2026", or "2025" for a whole-year report. */
const financePeriod = (report: FinanceReport) =>
  `${report.quarter ? `Q${report.quarter} ` : ''}${report.reporting_year}`;

function financeRecord(reportId: string): AssistantRecord | null {
  const report = getFinanceReportById(reportId);
  if (!report) return null;
  const isBalance = report.period_type === 'point_in_time';
  const covers = isBalance
    ? `as of ${longDate(report.as_of_date ?? report.period_end)}`
    : `${longDate(report.period_start)} to ${longDate(report.period_end)}`;
  const observations = getObservationsForReport(reportId);
  const text = lines(
    `Finance report: ${report.report_title_exact}, ${financePeriod(report)}. Fund: ${titleCase(report.fund_type)}.`,
    `Period: ${covers}.`,
    report.period_type === 'cumulative_ytd' &&
      report.quarter !== 1 &&
      'Figures are running totals since January 1, not the amount for the quarter alone. Say so; the quarter alone is not published.',
    ...observations
      .slice(0, 10)
      .map(
        item =>
          `- ${item.metric_label_exact}, ${covers}: ${peso(item.amount)} (${titleCase(item.value_basis).toLowerCase()})`
      ),
    observations.length > 0
      ? 'The report does not state its currency unit; pesos are assumed. These are figures from selected official reports, not audited statements or a complete history. Do not add or subtract them.'
      : 'Its amounts are not published on BetterSanFernando. They are in the official report.'
  );
  return {
    id: `finance:${reportId}`,
    title: `${report.report_title_exact} (${financePeriod(report)})`,
    href: '/transparency/finance',
    officialUrl: report.official_page_url ?? undefined,
    summary: clip(text, 300),
    text,
  };
}

const ABOUT: AssistantRecord = {
  id: 'about-site',
  title: 'About BetterSanFernando',
  href: '/about',
  summary:
    'BetterSanFernando is an independent, community-run information site.',
  text: 'BetterSanFernando is an independent, community-run civic information site about the City of San Fernando, Pampanga. It is not an official City Government website and is not affiliated with the City Government. It republishes information from official sources and links to them. It cannot accept applications, payments or complaints. The official City website is cityofsanfernando.gov.ph.',
};

const documentsById = new Map(
  getSearchDocuments().map(document => [document.id, document])
);

function build(id: string): AssistantRecord | null {
  switch (id) {
    case 'solo-parent-new':
      return soloParentRecord();
    case 'health-centers':
      return healthCentersRecord();
    case 'hotlines':
      return hotlinesRecord();
    case 'water-resources':
      return waterRecord();
    case 'city-population':
      return populationRecord();
    case 'about-site':
      return ABOUT;
  }
  const separator = id.indexOf(':');
  const kind = id.slice(0, separator);
  const key = id.slice(separator + 1);
  if (kind === 'service') {
    const service =
      getServiceBySlug(key) ?? getServices().find(item => item.id === key);
    return service ? serviceRecord(service) : null;
  }
  if (kind === 'office') {
    const office = getCityOfficeById(key);
    return office ? officeRecord(office) : null;
  }
  if (kind === 'barangay') return barangayRecord(key);
  if (kind === 'projects') return projectListRecord(id);
  if (kind === 'project') {
    const project = getProjectById(key);
    return project ? projectRecord(project) : null;
  }
  if (kind === 'finance') return financeRecord(key);
  if (kind === 'hotline') return hotlinesRecord();

  const document = documentsById.get(id);
  if (!document) return null;
  const text = lines(
    `${document.kind}: ${document.title}`,
    document.description,
    document.metadata && `Details: ${document.metadata}`,
    document.descriptionText !== document.description &&
      clip(document.descriptionText, 300)
  );
  return {
    id,
    title: document.title,
    href: document.href,
    summary: `${document.kind}: ${clip(document.title, 200)}`,
    text,
  };
}

const cache = new Map<string, AssistantRecord>();

/** Resolves a record ID; unknown or malformed IDs return null. */
export function getAssistantRecord(id: string): AssistantRecord | null {
  const cached = cache.get(id);
  if (cached) return cached;
  const record = build(id);
  // Bounded by the published records plus the few valid list filters.
  if (record && cache.size < 2000) cache.set(id, record);
  return record;
}
