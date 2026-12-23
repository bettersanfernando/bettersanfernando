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

  const seoTitle = projectSeoTitle(project, getProjects(), t);

  const metadata = buildPageMetadata({
    title: seoTitle,
    // Short facts first, then the unique title, because results cut long text.
    description: t(
      '{{type}} in {{barangay}}. Recorded status: {{status}}. {{title}}',
      {
        title: seoTitle,
        type: enumLabel(t, project.project_type),
        barangay: project.barangay ?? t('the City of San Fernando, Pampanga'),
        status: enumLabel(t, project.lifecycle_status),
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
