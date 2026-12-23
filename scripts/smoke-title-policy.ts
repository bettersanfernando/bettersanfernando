import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getProjects } from '../src/data/civic/projects.ts';
import { getServices, getServiceHref } from '../src/data/civic/services.ts';
import { getCityOffices } from '../src/data/civic/government.ts';
import {
  categories,
  getCategoryDisplay,
} from '../src/app/[locale]/services/categories.ts';
import { createPageT } from '../src/i18n/page-t.ts';
import {
  NAME_LIMIT,
  HOME_TITLE,
  HOME_TITLE_FIL,
  finalDetailTitle,
  inCity,
  serviceDisplayName,
  projectSeoTitle,
  serviceSeoTitle,
  officeSeoTitle,
} from '../src/lib/detailTitles.ts';

const projects = getProjects();
const services = getServices();
const offices = getCityOffices();
const translations = (names: string[]) =>
  createPageT(
    Object.assign(
      {},
      ...names.map(name =>
        JSON.parse(readFileSync(`public/locales/fil/${name}.json`, 'utf8'))
      )
    )
  );
// Internal codes that must never stand in for a name: "CSWDO — Assistance
// Programs service 03", "(proj-2024-…)", "(charter-2026-…)", "— 00335".
const CODED =
  /\b(?:service|serbisyo|record) \d|proj-\d|charter-\d|— \w*\d{3,}$/i;
const words = (text: string) =>
  text.toLowerCase().match(/[\p{L}\d]{4,}/gu) ?? [];

let analyzed = 0;
const summary: Record<string, { count: number; maxLength: number }> = {};
for (const locale of ['en', 'fil'] as const) {
  const t =
    locale === 'fil'
      ? translations(['shared', 'services-shared', 'services-detail'])
      : createPageT({});
  const titles = new Map<string, string>();
  const check = (title: string, route: string, family: string) => {
    assert.ok(title.trim(), `Empty title: ${route}`);
    assert.ok(!/\{\{/.test(title), `Unfilled title: ${route}: ${title}`);
    assert.ok(!CODED.test(title), `Coded title: ${route}: ${title}`);
    assert.ok(
      title.length <= NAME_LIMIT + ' in San Fernando, Pampanga'.length,
      `Long title (${title.length}): ${route}: ${title}`
    );
    assert.ok(
      !titles.has(title),
      `Duplicate title: ${titles.get(title)} and ${route}: ${title}`
    );
    titles.set(title, route);
    analyzed++;
    const key = `${locale}/${family}`;
    const result = summary[key] ?? { count: 0, maxLength: 0 };
    result.count++;
    result.maxLength = Math.max(result.maxLength, title.length);
    summary[key] = result;
  };
  for (const project of projects) {
    const title = projectSeoTitle(project, projects, t);
    assert.ok(
      title.startsWith(project.project_name.slice(0, 100)),
      `Project title must lead with the published name: ${title}`
    );
    assert.match(
      title,
      /San Fernando/,
      `Project title needs the city: ${title}`
    );
    check(
      finalDetailTitle(title),
      `${locale}/projects/${project.id}`,
      'projects'
    );
  }
  for (const service of services) {
    const name = serviceDisplayName(service, services);
    const title = serviceSeoTitle(service, services, t);
    assert.ok(
      title.startsWith(name),
      `Title must lead with the name: ${title}`
    );
    assert.match(
      title,
      /San Fernando/,
      `Service title needs the city: ${title}`
    );
    assert.doesNotMatch(name, /…$/, `Service name must not be cut: ${name}`);
    assert.doesNotMatch(
      name,
      /\p{Lu}{4,} \p{Lu}{4,}|MAINTENANCE/u,
      `Service title must not shout: ${name}`
    );
    // A shortened name may only reuse words the official record itself uses.
    const official = new Set(
      words(
        [
          service.title,
          service.description,
          service.office.name,
          getServiceHref(service),
          ...service.client_steps.map(step => step.instruction),
          'replacement renewal payment reconnection second charter entry cedula individuals',
        ].join(' ')
      )
    );
    for (const word of words(name)) {
      assert.ok(
        official.has(word),
        `"${word}" is not in the official record of "${service.title}"`
      );
    }
    if (locale === 'fil') {
      assert.notEqual(
        title,
        serviceSeoTitle(service, services, createPageT({})),
        `Filipino title must be localized: ${title}`
      );
    }
    check(
      finalDetailTitle(title),
      `${locale}${getServiceHref(service)}`,
      'services'
    );
  }
  for (const [, slug] of categories) {
    const title = inCity(getCategoryDisplay(slug, t).name, t);
    assert.match(title, /San Fernando, Pampanga/);
    check(finalDetailTitle(title), `${locale}/services/${slug}`, 'categories');
  }
  for (const office of offices) {
    const title = officeSeoTitle(office, t);
    assert.match(
      title,
      /San Fernando/,
      `Office title needs the city: ${title}`
    );
    check(
      finalDetailTitle(title),
      `${locale}/government/offices/${office.office_id}`,
      'offices'
    );
  }
  check(locale === 'fil' ? HOME_TITLE_FIL : HOME_TITLE, `${locale}/`, 'home');
}
console.log(
  `[smoke-title-policy] ${analyzed} titles are unique, descriptive, and free of internal codes`
);
console.log(summary);
