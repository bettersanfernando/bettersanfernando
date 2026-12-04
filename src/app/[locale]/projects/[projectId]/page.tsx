import { notFound } from 'next/navigation';
import ProjectDetailView from './ProjectDetailView';
import {
  getProjectById,
  getProjectEvidence,
  getProjects,
} from '../../../../data/civic/projects';
import { getObservationsForProject } from '../../../../data/civic/projectCostUtilization';
import { getPageT } from '../../../../i18n/server';
import { enumLabel } from '../../statistics/enum-labels';
import { buildPageMetadata } from '../../../../lib/metadata';
import {
  finalDetailTitle,
  projectSeoTitle,
} from '../../../../lib/detailTitles';

// Unknown IDs call notFound() (a real HTTP 404).
//
// ProjectDetailView is a plain Server Component — it no longer depends on
// @bettergov/kapwa (which forced a client boundary) and has no interactive
// state of its own.

export function generateStaticParams() {
  return getProjects().map(project => ({ projectId: project.id }));
}

// Every published ID is prerendered above and retired IDs 308 in
// next.config.ts, so unknown IDs 404 without an on-demand render/ISR write.
export const dynamicParams = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const project = getProjectById(projectId);
  if (!project) return {};
  const { t, locale } = await getPageT('projects-detail');

  const title = getProjects().some(
    candidate =>
      candidate.id !== project.id &&
      candidate.project_name === project.project_name
  )
    ? `${project.project_name} (${project.id})`
    : project.project_name;
  const seoTitle = projectSeoTitle(
    project,
    getProjects(),
    enumLabel(t, project.project_type),
    t,
    (type, place, year) =>
      t('{{type}} in {{place}} ({{year}})', { type, place, year })
  );

  const status = enumLabel(t, project.lifecycle_status);
  // Leads with the page's own (guaranteed-unique) title: type/barangay/
  // status alone collide constantly (243 of 324 projects share a
  // type+barangay+status tuple with at least one other project), so every
  // page's meta description must include something that actually
  // distinguishes it — the project's own name does that naturally.
  const metadata = buildPageMetadata({
    title: seoTitle,
    // Only the wrapper is authored; the title, barangay and labels come from the record.
    description: t(
      '{{title}} — a {{type}} project in {{barangay}}, currently {{status}}.',
      {
        title,
        type: enumLabel(t, project.project_type),
        barangay: project.barangay ?? t('the City of San Fernando, Pampanga'),
        status: `${status.charAt(0).toLowerCase()}${status.slice(1)}`,
      }
    ),
    path: `/projects/${project.id}`,
    locale,
  });
  return finalDetailTitle(seoTitle) === seoTitle
    ? { ...metadata, title: { absolute: seoTitle } }
    : metadata;
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const project = getProjectById(projectId);

  if (!project) {
    notFound();
  }

  const evidence = getProjectEvidence(project.id);
  const costUtilizationObservations = getObservationsForProject(project.id);

  return (
    <ProjectDetailView
      project={project}
      evidence={evidence}
      costUtilizationObservations={costUtilizationObservations}
    />
  );
}
