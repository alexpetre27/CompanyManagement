"use client";

import { PageHeader } from "@/components/PageContainer";
import { ProjectsToolbar } from "@/components/projects/ProjectToolbar";
import { useViewer } from "@/components/ViewerContext";
import { ButtonSkeleton, LoadingPage, ProjectCardsSkeleton } from "@/components/skeletons";
import { PAGE_COPY } from "@/lib/page-copy";

const noop = () => {};

export default function Loading() {
  const { isAdmin } = useViewer();

  return (
    <LoadingPage label="Loading projects">
      <PageHeader
        title={PAGE_COPY.projects.title}
        description={PAGE_COPY.projects.description}
        actions={isAdmin && <ButtonSkeleton className="w-33" />}
      />

      {/* The real toolbar, inert until the page arrives: it looks exactly as it will. */}
      <div inert>
        <ProjectsToolbar
          searchTerm=""
          setSearchTerm={noop}
          filterStatus="ALL"
          setFilterStatus={noop}
          viewMode="grid"
          setViewMode={noop}
        />
      </div>

      <ProjectCardsSkeleton count={6} />
    </LoadingPage>
  );
}
