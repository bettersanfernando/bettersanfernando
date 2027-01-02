# BetterSanFernando Site Architecture

## Status and scope

This document is the authoritative information architecture for the public
BetterSanFernando website. It defines the site's major sections, canonical
route hierarchy, route ownership, overlap decisions, and publication rules.
It distinguishes implemented routes from deferred concepts that do not yet
have a public route.

The Next.js App Router application is the sole implementation: 599 canonical
URLs and 16 permanent aliases passed the Batch 7 parity audit, and the legacy
Vite/React Router application has been retired. `/government/structure`
remains a deferred concept, not an implemented route. Redirect implementation
is defined in `next.config.ts` and verified by the route smoke tests.

## Product purpose and position

BetterSanFernando is an independent civic-information and transparency portal
for the City of San Fernando, Pampanga. Its purpose is to make verified local
government information easier to find, understand, compare, and trace to the
records that support it.

BetterSanFernando is not the official website, service, or publication of the
City Government of San Fernando. It is not affiliated with, endorsed by, or
authorized to speak on behalf of the City Government. The site must never use
language, branding, metadata, or interface patterns that imply otherwise.

In particular:

- official City Government contact information must be labeled as official
  source information, not as a way to contact BetterSanFernando;
- `/government/contact` is the single canonical Contact page; `/contact` is a
  permanent redirect alias to it, and BetterSanFernando does not claim to
  receive or forward messages sent through the official channels it lists;
- source links lead readers to official publications, but BetterSanFernando's
  interpretation, organization, and presentation remain independent; and
- every major public surface should make the independent/not-official position
  understandable without requiring readers to inspect repository documentation.

## Repository and data boundary

The public and private repositories have different responsibilities.

### Public frontend repository

`bettersanfernando` is the public website repository. It may contain:

- application code and public documentation;
- public website content that has passed publication review;
- versioned, frontend-safe generated civic-data exports under
  `src/data/generated/civic/`; and
- the typed application-facing access layer under `src/data/civic/`.

Application code should consume civic records through `src/data/civic/`, not
import generated JSON or GeoJSON files directly. The access layer validates
the public contract and preserves important distinctions such as project
lifecycle state, evidence authority, and separate budget, bid, and contract
amounts.

### Private canonical-data repository

`bettersanfernando-data` is the canonical research and provenance repository.
It may contain raw PDFs and workbooks, recovery queues, source manifests,
conflict analysis, privacy-sensitive fields, research notes, and records that
have not been approved for public release.

The private repository is not a runtime content source for the public website.
The frontend must not read it during a build, copy its raw directories, or
publish a record merely because that record exists privately. Public use
requires a deliberate, versioned, frontend-safe export with an explicit field
allowlist and publication review.

`civic-data.config.json` pins the canonical data release and public export
contract. The generated manifest is the authority for which datasets are
included in a release, their checksums and record counts, and which private
domains were intentionally excluded.

## Navigation model

The top-level navigation has exactly seven items, in this order:

1. Home
2. Services
3. Projects
4. Government
5. Transparency
6. About
7. Contact

Statistics is a real content area, but it is part of Transparency. It must not
become an eighth top-level navigation item. Routes under `/statistics` and
`/barangays` should activate the Transparency navigation state.

Search and the civic assistant (`/assistant`) are header utilities, not
top-level items. The assistant also has a floating button on every other page
(`src/components/layout/AssistantLauncher.tsx`); it hides while the footer is
in view and moves clear of controls inside `data-launcher-avoid` regions. None of these links prefetch the assistant.

Procurement is cross-linked from Projects and Transparency, but it is not a
top-level navigation section. Legislation is owned by Government, even though
legislative records can also be referenced from Transparency.

The mega menu and mobile drawer render only once opened, so the footer
(`footerNavigation`) carries the priority service categories as plain links in
every page's HTML. Keep that list short. Service and office records also link to
a few neighbouring records, so none is reachable only from a `?page=N` list.

## Page titles and language alternates

Record titles are built in `src/lib/detailTitles.ts`: the published name first,
then the city, never an internal ID or office code. Long Citizen's Charter names
get an everyday short form in the title only; the H1 keeps the official name.

`languageAlternates()` in `src/lib/metadata.ts` supplies the `hreflang` values
for pages and the XML sitemap: `en`, `tl`, and `x-default` (English). Google
accepts only two-letter ISO 639-1 codes there, so Filipino is `tl`, while
`<html lang="fil">` and the `/fil` routes stay as they are.

## Canonical route hierarchy

The hierarchy below defines route ownership. Child routes may be added only
when they represent a distinct user purpose and have enough verified data to
support that purpose.

```text
/
├── services
│   ├── business
│   │   └── :serviceSlug
│   ├── employment
│   ├── health-services
│   ├── education
│   ├── assistance-programs
│   ├── social-welfare
│   ├── senior-citizens
│   ├── pwd-services
│   ├── youth-services
│   ├── civil-registry
│   ├── infrastructure-public-works
│   ├── housing-land-use
│   ├── utilities-water
│   ├── property-taxes
│   ├── agriculture-fisheries
│   ├── environment
│   └── disaster-preparedness
├── projects
│   ├── :projectId
│   ├── city-projects
│   ├── map
│   ├── sources
│   └── methodology
├── procurement
│   ├── bid-results
│   └── contracts
├── government
│   ├── contact
│   ├── offices
│   ├── hotlines
│   ├── barangay-contacts
│   └── links
├── legislation
│   ├── executive-orders
│   ├── ordinances
│   └── resolutions
├── transparency
│   ├── full-disclosure
│   ├── documents
│   ├── finance
│   ├── 2027-budget
│   ├── sources
│   └── methodology
├── statistics
│   ├── city-profile
│   ├── population
│   ├── demographics
│   ├── government
│   ├── legislation
│   ├── projects
│   ├── project-spending
│   ├── procurement
│   └── public-records
├── barangays
├── about
├── sitemap
├── accessibility
├── assistant
├── search
└── llms.txt
```

`/projects/city-projects` is the canonical project directory and
`/llms.txt` is a current non-HTML discovery route. `/contact` is a redirect
alias to `/government/contact`, not a canonical page. `/government/structure`
remains deferred until a verified, frontend-safe organizational structure
dataset supports it.

`/llms.txt` is prerendered from constant text. HTML implementations share
`src/app/[locale]/`, whose root layout enumerates English and Filipino. Server
translation helpers read `next/root-params`, so informational pages and known
civic-record detail URLs are prerendered in both languages. Configuration rewrites
map unprefixed English URLs to internal `/en/...` output; `/en/...` requests
redirect to their unprefixed public URLs. Filipino URLs remain `/fil/...`.
Ordinary page rendering has no request-header dependency. A Filipino-only
Proxy supplies the locale to the global unmatched 404, which has no route
parameters; it does not rewrite or render valid pages.

Eleven filter/search directories retain query-specific server rendering;
service-category directories also render per request to expose addressable
pagination. `/projects` retains its legacy query redirect. Record-family fallbacks
preserve legacy service redirects and localized missing-record responses,
and Next's global not-found page preserves genuine localized 404s with the
existing server-rendered shell. Static literal
pages disable unsupported-parameter fallbacks at the page level, so they do
not require runtime functions. See
[VERCEL-DEPLOYMENT-FOOTPRINT.md](VERCEL-DEPLOYMENT-FOOTPRINT.md) for the build
classification, compute/storage measurements, and validation results.

Routes in the hierarchy are architectural destinations, not promises of
immediate publication. Pages without sufficient verified public data should
remain deferred rather than being filled with generic, inferred, or
non-San Fernando content.

## Section responsibilities

### Home

Home explains what BetterSanFernando is, establishes its independent status,
and directs residents to the site's most useful verified content. It may show
small summaries derived from public datasets, but it must not use counts or
highlights that imply comprehensive coverage.

Home is not a government promotional page, a news feed, or an official service
portal.

### Services

Services answers resident-centered questions such as what a service is, who
may use it, what is required, where to go, what it costs, and how long it
takes. A service page requires current, local, authoritative guidance. An
office name or generic national procedure is not enough to establish a City
of San Fernando service process.

The Services section owns transactional and assistance guidance. It does not
own office-directory records, project records, or general government
structure. Those may be linked as supporting context.

Audience-specific destinations such as Senior Citizens and PWD Services may
remain separate when they contain materially tailored guidance. Otherwise,
they should be represented as views or subsections of the Social Welfare hub,
not duplicate pages.

### Projects

Projects presents the public, verified city-project dataset and the evidence
connected to each project. It owns:

- the project list and project-detail experience;
- geographic exploration of project records;
- project-specific evidence and source records; and
- the methodology for normalizing and verifying project facts.

The current project dataset contains 324 records and 563 public evidence
records in a bounded infrastructure/public-works subset. Its 85 NTA-sourced
projects use `IMPLEMENTATION_REPORTED`: an official implementation or
utilization report describes project activity without independently
establishing an award, signed contract, payment, disbursement, or physical
verification.
It does not represent every project undertaken by the City, every procurement,
or all historical activity. Project lifecycle states are evidence states, not
claims of physical progress. For example, `AWARDED` does not mean construction
started, and the absence of `COMPLETED` evidence does not mean a project was
not completed.

### Procurement

Procurement explains and exposes procurement records related to bids, awards,
and contracts. It is a distinct record domain from Projects:

- a project describes the civic work or asset;
- procurement evidence describes a purchasing or award process; and
- one project may be supported by several procurement records.

The canonical procurement namespace is `/procurement`. It is linked from both
Projects and Transparency because it connects operational project information
with public accountability records.

Procurement pages must not imply citywide coverage when the available export
contains only the bounded records connected to the verified project subset.
Awards and contracts must also remain distinct: an award record is not, by
itself, a verified executed contract.

### Government

Government helps readers understand and contact the institutions of the City
Government. It owns the government landing page, structure, offices, central
contact information, citywide hotlines, the barangay-level Barangay
Secretary/BHERT contact directory, official links, and access to legislation.
`/government/barangay-contacts` is a separate, barangay-scoped directory from
`/government/hotlines`; it must never be presented as a citywide
emergency-dispatch destination.

The Government landing page is a directory hub, not a license to publish an
unsupported organizational chart, current-official roster, or generic
starter-kit categories. Office pages should distinguish verified fields from
missing fields and show when contact information was last checked.

### Legislation

Legislation is a Government-owned record area with its own `/legislation`
namespace. Executive orders, ordinances, and resolutions remain separate
collections because they have different issuing authorities, evidence, and
coverage.

Collection counts must be described as records available in
BetterSanFernando, not as totals produced by the City. A bounded or partial
collection count — including the 2 currently subject-verified resolutions —
means only that BetterSanFernando has verified and published that many
individual records; it never implies the City issued, adopted, or holds
exactly that many measures. Archive-range metadata (e.g. the 2022/2023
resolution and ordinance range counts in `statistics/public-records-coverage.json`)
must remain clearly separate from individually published records and is
never expanded into individual entries.

### Transparency

Transparency explains what public records are available, how facts are
supported, what is known about spending and procurement, and where the data is
incomplete. It owns:

- full-disclosure document discovery;
- cross-domain official documents;
- City Finances (`/transparency/finance`);
- the FY2027 national budget comparison (`/transparency/2027-budget`);
- the site-wide source inventory;
- site-wide verification methodology and limitations; and
- the Statistics content area.

Transparency cross-links Projects, Procurement, Government, and Legislation
but does not duplicate their primary record experiences.

`/transparency/documents` is a hybrid discovery hub backed by a bounded,
publication-reviewed nine-record export. It groups Citizen’s Charters,
business forms, and privacy documents while linking laws, Full Disclosure,
procurement, projects, and services to their existing canonical datasets.
The collection is partial; held and excluded documents remain unpublished.

`/transparency/2027-budget` is published under the public title "2027 National
Budget": six verified FY2027 proposed national-budget project lines associated
with the City of San Fernando, Pampanga, comparing the National Expenditure
Program with House Bill 10858. They are proposed national appropriations, not
City spending; the page is a curated partial list and is kept separate from
local projects, procurement, and finance.

`/transparency/finance` is published under the public title "City Finances":
55 owner-approved official aggregate finance reports and 124 non-additive
observations. It provides a coverage summary by report family/fund/year, a
searchable and filterable report catalog, and comparisons limited to
observations sharing the same report, fund, period, and accounting basis.
Currency and unit are unstated throughout, so amounts render as plain
numbers, never as PHP. Cumulative year-to-date quarters are never summed,
incompatible funds/periods/bases are never combined, no citywide spending
total is computed, and City Finances is never combined with the separate 298
Project Cost & Utilization observations.

### Statistics

Statistics provides careful summaries derived from verified public datasets.
It is a content area under Transparency, even though it uses the clean
`/statistics` namespace.

Statistics pages answer aggregate questions; they do not replace the
underlying record lists. Every statistic must state its source dataset,
reference period, coverage, and relevant limitations. Counts of records in
BetterSanFernando must never be labeled as total government output.

`/statistics/population` owns city and barangay population comparisons.
`/statistics/demographics` presents 2024 household population and
households, 2020 age/sex structure with derived age bands, and a 2023
poverty small area estimate, each kept in its own reference period; it must
never blend those periods into one trend or conflate household population
with the total population shown on `/statistics/population`. Population
density remains held pending an available PSA source table.

`/statistics/government` presents a verified, partial City Government entity
and relationship summary backed by the `government-structure-summary`
export: reconciled entities, official-directory match counts, verified
public facilities/service units, and explicitly verified relationships only.
It must never claim a total office count or a complete organizational chart,
and must never convert a held or unresolved classification into a
hierarchy.

`/statistics/project-spending` is published under the public title "Project
Cost & Utilization," scoped strictly to source-reported, year-to-date
cost-utilization observations (Total Cost Incurred to Date and physical
completion): 298 observations covering 109 of 324 projects, including 108
projects with repeated observations. Source currency is unstated. Approved budget, winning bid,
contract amount, and this year-to-date utilization figure are different
concepts and must never be collapsed into a single ambiguous "spending"
value, and none of them may be presented as actual expenditure or payment.

`/statistics/legislation` compares BetterSanFernando's published 13 Executive
Orders, 11 Ordinances, and 2 Resolutions by count and by published year,
using the same `statistics/public-records-coverage.json` per-type coverage
metadata that backs `/statistics/public-records`. Archive-range positions
(e.g. the 2022/2023 resolution and ordinance ranges) are shown in a
clearly separate table and are never counted toward these three totals. It
must never infer legal effect, current validity, repeal status, sponsors,
authors, or complete archive coverage, and its counts describe
BetterSanFernando's verified published holdings, not the City's total
legislative output.

`/statistics/public-records` presents per-dataset coverage — publication
status, years, limitations, and canonical destination — for every dataset
BetterSanFernando currently publishes, backed by the
`statistics/public-records-coverage.json` export. Each metric keeps its own
unit label (projects, evidence records, structured services, documents,
executive order records, ordinance records, resolution records); different
units must never be added together into one "total public records" figure.
The 55 City Finances reports appear only as a separate related collection,
never folded into the core metrics.

### Barangays

`/barangays` is a barangay-centered directory that may combine verified PSGC
identity, population, urban/rural classification, and geographic boundaries.
It is distinct from `/statistics/population`, which is comparison-centered.

`/barangays` itself remains scoped to PSGC identity, population, classification,
and geography; it does not embed named contacts. Named Barangay Secretary and
BHERT (Barangay Health Emergency Response Team) contacts are published
separately at `/government/barangay-contacts`, following a publication-review
and privacy decision and a dedicated safe export
(`government/barangay-contacts.json`). That directory is barangay-scoped, not
a citywide emergency-dispatch destination — see `/government/hotlines` for
that purpose.

### About

About explains the project's purpose, independence, sourcing principles,
governance, and ways to contribute. It should make clear that the portal is a
community civic project rather than a City Government publication.

### Contact

`/government/contact` is the single canonical Contact page: a concise hub
that helps residents quickly identify the correct verified official contact
channel (emergency contacts, general City Hall/Heroes Hall lines, and links
to the fuller hotline, barangay-contact, official-link, and services
directories). `/contact` is a permanent redirect alias, not a distinct page.
There is no separate BetterSanFernando feedback channel; the page must not
claim that BetterSanFernando receives or forwards messages sent through the
official channels it lists, and must not include a contact form or collect
resident information.

### Search

Search is a utility rather than a top-level section. The current local
MiniSearch index is provided through `src/data/civic/search.ts` and indexes
only published, verified content and canonical destinations. Redirect aliases,
planned placeholders, and withdrawn legacy content should not appear as
independent results.

An entity relationship does not establish search relevance for every child
record. Office aliases identify the responsible office; services receive only
category and service-slug aliases. Office acronyms and names remain searchable
through service identifiers and native text. A category alias must reasonably
describe every published service in that category for the resident's intent.

Check canonical records and provenance in the data repository first, then the
publication-reviewed export. Prefer native titles, descriptions, and identifiers
when they already match. Use a stable office/facility ID, service slug, project
ID, or hotline ID for narrower intent, and verify both the intended ranking and
unrelated sibling records. An office may be a useful destination when its
specific transaction is not published; never use a held record as a public
target or alias a different transaction merely to avoid empty results. Named
projects without matching published records are not aliases for general service
intake.

Office, service-category, and City Projects directories expose their default
inventory through server-rendered pagination links. Page one uses the clean
directory canonical; later default pages use `?page=N` self-canonicals and
matching EN/FIL alternates. Search, filter, and non-default sort variants keep
the clean directory canonical. Pagination URLs are not added to the XML sitemap.
The locale selector links to the corresponding public EN/FIL path and preserves
the query string. Project records link to the Barangay Directory only when the
published record supplies a barangay PSGC association.

## Projects, Procurement, Transparency, and Statistics

These areas are related but answer different questions:

| Area         | Primary question                                                                              | Primary unit                           | Owns                                                                 |
| ------------ | --------------------------------------------------------------------------------------------- | -------------------------------------- | -------------------------------------------------------------------- |
| Projects     | What civic work is represented in the verified dataset?                                       | Project                                | Project records, detail pages, map, project evidence context         |
| Procurement  | What bid, award, or contract records support purchasing activity?                             | Procurement record                     | Bid results, awards, contracts, procurement-specific browsing        |
| Transparency | What public records and accountability information are available, and how are they supported? | Source collection or disclosure domain | Disclosure documents, finance, source inventory, verification policy |
| Statistics   | What carefully bounded patterns can be derived from published records?                        | Aggregate measure                      | Population, project, procurement, and public-record summaries        |

Cross-navigation is expected. Duplicate canonical pages are not.

## Sources, evidence, and methodology

A source or evidence page and a methodology page have different
responsibilities.

### Source and evidence pages

Source pages answer:

- Which public record supports this fact?
- Who published it?
- What document or page can the reader inspect?
- What fields does the record establish?
- Was only a landing page recovered, or is the document itself available?

`/projects/sources` is project-specific and may expose evidence records tied
to projects. `/transparency/sources` is cross-domain and inventories the
sources behind all published civic datasets.

### Methodology pages

Methodology pages answer:

- How were records accepted, normalized, linked, and checked?
- How are conflicts and missing values handled?
- What does a status, amount, or classification mean?
- What is outside the dataset's scope?
- What limitations should affect interpretation?

`/projects/methodology` owns project-domain rules.
`/transparency/methodology` owns the cross-domain publication, verification,
and limitation model. Verification and limitations are sections of that
canonical page, not separate duplicate destinations.

## Trust model

The public trust path is:

```text
FACT -> SOURCE -> OFFICIAL LINK
```

### Fact

A fact is the value BetterSanFernando presents: a project name, population,
office phone number, document number, amount, date, or classification. Facts
must come from the frontend-safe export or separately reviewed public content.

### Source

The source record explains the provenance that supports the fact. It should
identify the publisher, source type, relevant date or reporting period, and
which fields the record establishes. A fact may have more than one source,
and conflicting sources must remain visible rather than being silently
collapsed.

### Official link

When an official public page or attachment is available, the source should
link to it so readers can inspect the primary publication. A missing or
unrecovered official link must be represented honestly. BetterSanFernando
must not fabricate a URL or upgrade a secondary reference to a primary
official source.

The trust path must remain usable in both directions: readers should be able
to move from a fact to its evidence, while source pages should make clear
which published facts they support.

## Bounded data and completeness

Every dataset must be presented according to its actual scope.

- A verified subset is labeled a bounded, verified subset.
- Dataset record counts describe BetterSanFernando's holdings, not total City
  Government activity.
- Missing records are not evidence that the underlying government activity
  did not occur.
- An empty collection means no record currently satisfies the project's
  evidence standard, not that the City produced none.
- A source archive described as complete must name the bounded archive or
  visible listing that was captured and the date of verification.
- Filters and charts operate on the published subset. Their totals must not be
  generalized beyond that subset.
- Unknown, missing, not applicable, and zero are different values and must not
  be presented interchangeably.
- Dates must preserve their meaning: document date, effective date, reference
  year, status-as-of date, and verification date are not substitutes for one
  another.
- Project amounts must retain their semantics. Approved budget, winning bid,
  contract amount, and expenditure must not be flattened into "cost" or
  "spending."
- Project evidence state must not be presented as physical implementation
  state.
- A privacy-sensitive or non-exported private dataset must not be summarized
  publicly unless an approved aggregate export explicitly permits it.

Pages should display a concise coverage statement near the information it
qualifies, with a link to the relevant methodology or source page for detail.

## Canonical routes and redirects

The following implemented decisions resolve overlaps in the current navigation
and route hierarchy. `next.config.ts` implements the 16 permanent aliases.

| Current or proposed route          | Canonical destination                    | Decision                                                                     |
| ---------------------------------- | ---------------------------------------- | ---------------------------------------------------------------------------- |
| `/government/offices`              | `/government/offices`                    | Canonical searchable office directory, including verified contact fields     |
| `/government/directory`            | `/government/offices`                    | Permanent redirect; may preserve a directory view query if needed            |
| `/government/contacts`             | `/government/offices`                    | Permanent redirect; may target a contact-details anchor or view              |
| `/government/contact`              | `/government/contact`                    | Canonical single Contact page: a concise, verified government-contact hub    |
| `/contact`                         | `/government/contact`                    | Permanent redirect; no distinct BetterSanFernando feedback channel           |
| `/procurement`                     | `/procurement`                           | Canonical procurement overview                                               |
| `/transparency/procurement`        | `/procurement`                           | Permanent redirect; Transparency cross-links the canonical page              |
| `/procurement/contracts`           | `/procurement/contracts`                 | Canonical contracts and awards destination                                   |
| `/transparency/contracts`          | `/procurement/contracts`                 | Permanent redirect                                                           |
| `/projects/dashboard`              | `/statistics/projects`                   | Permanent redirect; aggregate project analysis belongs to Statistics         |
| `/statistics/projects`             | `/statistics/projects`                   | Canonical project-statistics page under Transparency                         |
| `/projects/sources`                | `/projects/sources`                      | Canonical project evidence/source page                                       |
| `/projects/data-sources`           | `/projects/sources`                      | Permanent redirect                                                           |
| `/projects/methodology`            | `/projects/methodology`                  | Remains distinct from the source inventory                                   |
| `/government/documents`            | `/transparency/documents`                | Permanent redirect; cross-domain document discovery belongs to Transparency  |
| `/transparency/documents`          | `/transparency/documents`                | Canonical official-document discovery page                                   |
| `/transparency/full-disclosure`    | `/transparency/full-disclosure`          | Canonical filterable Full Disclosure collection                              |
| `/transparency/archive`            | `/transparency/full-disclosure`          | Permanent redirect unless a future design proves a distinct archive workflow |
| `/transparency/methodology`        | `/transparency/methodology`              | Canonical cross-domain methodology page                                      |
| `/transparency/verification`       | `/transparency/methodology#verification` | Permanent redirect to the verification section                               |
| `/transparency/limitations`        | `/transparency/methodology#limitations`  | Permanent redirect to the limitations section                                |
| `/statistics/population`           | `/statistics/population`                 | Canonical city and barangay population experience                            |
| `/statistics/population/barangays` | `/statistics/population#barangays`       | Permanent redirect to the barangay comparison section                        |

Additional legacy-route decisions:

- `/government/departments` permanently redirects to `/government/offices`
  rather than preserving the starter-kit department hierarchy.
- `/government/reports-and-statistics` should redirect to `/statistics` or a
  more specific canonical statistics page.
- `/government/transparency-documents` permanently redirects to
  `/transparency/documents`.
- generic starter-kit News, Guides and Regulations, and Public Consultations
  routes are not part of this architecture. They require a future scope
  decision rather than automatic preservation.
- the footer's `/philippines/hotlines` permanently redirects to
  `/government/hotlines`, since the legacy footer route is retained.

Redirect aliases must not appear as separate navigation items, sitemap
entries, canonical metadata URLs, analytics destinations, or search results.

## Route and filter principles

Canonical routes identify durable resources. Query parameters identify views
of those resources.

Use path segments for:

- distinct content types with a stable public identity;
- a specific record such as `/projects/:projectId`; and
- a section whose purpose differs materially from its parent.

Use query parameters for:

- search terms;
- lifecycle, type, year, barangay, office, document, and source filters;
- sort order;
- pagination; and
- optional table, card, or map views of the same records.

Filters must not create duplicate planned pages or separate canonical URLs.
Useful filter state should be shareable in the URL. Default/empty filter
values should normalize to the canonical unfiltered route. Filters should be
derived from values actually present in the published dataset and should not
offer unsupported categories merely to make a page look complete.

Record identifiers in paths must be stable public identifiers from the safe
export, not array positions, private file paths, source hashes, or mutable
display names.

Every canonical page should emit its canonical URL. Redirects should preserve
safe, meaningful filters where the destination supports them and discard
obsolete parameters otherwise.

## Architecture acceptance rules

A new public page or route should be added only when all of the following are
true:

1. It has a clear user purpose not already served by a canonical page.
2. Its section ownership follows this document.
3. It has sufficient verified public data or reviewed editorial content.
4. Its source and completeness language can be stated honestly.
5. It does not require the frontend to read private canonical material.
6. It has an identified maintenance and reverification responsibility when
   the information is time-sensitive.
7. It does not create a second canonical URL for a filter, subsection, or
   presentation mode.

When these conditions are not met, the page should remain deferred. A planned
route is not evidence that its subject is publication-ready.

## Unresolved architecture questions

The following decisions remain outside this document's settled route model:

- whether all currently listed Services categories remain in scope after
  local service research, and which audience pages warrant separate routes;
- whether current elected officials belong in the initial Government scope
  and how term changes will be maintained;
- whether a dedicated historical Full Disclosure workflow eventually becomes
  different enough to justify a route separate from the filterable canonical
  collection.

These questions may change page scope or labels, but they do not change the
seven-item top-level navigation or the canonical overlap decisions above.
