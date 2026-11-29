"use client";

import { useState, useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Project } from "@/types/project";
import { ProjectCard } from "@/components/projects/ProjectCard";
import { ProjectListItem } from "@/components/projects/ProjectListItem";
import { Button } from "@/components/ui/button";
import { Plus, Search } from "lucide-react";
import { PageHeader } from "@/components/PageContainer";
import { ProjectsToolbar } from "@/components/projects/ProjectToolbar";
import { CreateProjectDialog } from "@/components/projects/CreateProjectDialog";
import { PAGE_COPY } from "@/lib/page-copy";

export function ProjectsView({
  initialProjects,
  isAdmin,
}: {
  initialProjects: Project[];
  isAdmin: boolean;
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("ALL");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const filteredProjects = useMemo(() => {
    const term = searchTerm.toLowerCase();
    return initialProjects.filter((project) => {
      const matchesSearch =
        project.name?.toLowerCase().includes(term) ||
        (project.description?.toLowerCase().includes(term) ?? false);

      const matchesFilter =
        filterStatus === "ALL" ||
        (project.status?.toUpperCase() || "") === filterStatus.toUpperCase();

      return matchesSearch && matchesFilter;
    });
  }, [initialProjects, searchTerm, filterStatus]);

  // A fragment, not a wrapper: header, toolbar and results are direct children of the
  // PageContainer and take its spacing, like the sections of every other page.
  return (
    <>
      <PageHeader
        title={PAGE_COPY.projects.title}
        description={PAGE_COPY.projects.description}
        actions={
          isAdmin && (
            <Button onClick={() => setIsCreateOpen(true)} className="h-10 rounded-lg px-4 text-sm font-semibold">
              <Plus size={16} aria-hidden="true" /> New Project
            </Button>
          )
        }
      />

      <ProjectsToolbar
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        filterStatus={filterStatus}
        setFilterStatus={setFilterStatus}
        viewMode={viewMode}
        setViewMode={setViewMode}
      />

      {filteredProjects.length > 0 ? (
        // Filtering and searching animate: cards that drop out fade away and the rest
        // glide to their new places. (popLayout needs a positioned parent.)
        <div
          className={
            viewMode === "grid"
              ? "relative grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
              : "relative flex flex-col gap-2"
          }
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {filteredProjects.map((project) => (
              <motion.div
                key={`${viewMode}-${project.id}`}
                layout
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              >
                {viewMode === "grid" ? (
                  <ProjectCard project={project} />
                ) : (
                  <ProjectListItem project={project} />
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      ) : (
        // Only animates when a search or filter empties the list, not on a page with no projects.
        <div
          className={`col-span-full flex flex-col items-center justify-center rounded-panel border border-dashed border-line bg-white py-16 text-center ${
            initialProjects.length > 0 ? "animate-in fade-in zoom-in-95 duration-300" : ""
          }`}
        >
          <div className="mb-4 flex size-14 items-center justify-center rounded-full bg-slate-100">
            <Search className="text-slate-400" size={22} aria-hidden="true" />
          </div>
          <h3 className="type-wide mb-1 font-bold text-ink">No projects found</h3>
          <p className="text-sm text-slate-500">Nothing matches this search and status. Change them or clear both.</p>
          <Button
            variant="link"
            className="mt-2 font-semibold text-indigo-600"
            onClick={() => {
              setSearchTerm("");
              setFilterStatus("ALL");
            }}
          >
            Clear all filters
          </Button>
        </div>
      )}

      {isAdmin && (
        <CreateProjectDialog
          isOpen={isCreateOpen}
          onOpenChange={setIsCreateOpen}
          isAdmin={isAdmin}
        />
      )}
    </>
  );
}
