import { auth } from "@/auth";
import { notFound, redirect } from "next/navigation";
import { PageContainer, PageHeader } from "@/components/PageContainer";
import { PanelHeader } from "@/components/Panel";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Github, Globe, Layers } from "lucide-react";
import { BackToProjects } from "@/components/projects/BackToProjects";
import { TechStack } from "@/components/projects/TechStack";
import { TeamList } from "@/components/projects/TeamList";
import { StatusBadge } from "@/components/projects/StatusBadge";
import { ProjectAdminActions } from "@/components/projects/ProjectAdminActions";
import { getProjectServer } from "@/lib/server/data";

/** Only allow http(s) links; anything else (e.g. javascript:) is dropped. */
function safeExternalUrl(url?: string | null): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export default async function ProjectDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const session = await auth();
  if (!session?.user) redirect("/login");

  const project = await getProjectServer(id);
  if (!project) notFound();

  const repoUrl = safeExternalUrl(project.repoUrl);
  const liveUrl = safeExternalUrl(project.liveUrl);
  const isAdmin = session.user.role === "ADMIN";

  // The version is already under the title, so it isn't repeated here.
  const details: { label: string; value: React.ReactNode }[] = [
    ...(project.port != null ? [{ label: "Port", value: project.port }] : []),
    ...(project.uptime ? [{ label: "Uptime", value: project.uptime }] : []),
    { label: "Updated", value: project.updatedAt || "N/A" },
  ];

  return (
    <PageContainer>
      <PageHeader
        above={<BackToProjects />}
        title={project.name}
        meta={<StatusBadge status={project.status} />}
        description={`Version ${project.version || "1.0.0"}`}
        actions={isAdmin && <ProjectAdminActions project={project} />}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="pb-6">
            <PanelHeader title="About" icon={<Layers size={16} />} />
            <div className="px-5">
              <p className="max-w-[70ch] text-[0.9375rem] leading-relaxed text-slate-600">
                {project.description || "No description provided."}
              </p>
              <TechStack technologies={project.techStack || []} />
            </div>
          </Card>

          <Card className="pb-5">
            <TeamList team={project.team || []} manageHref={isAdmin ? "/users" : undefined} />
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="pb-5">
            <PanelHeader title="Details" />
            <dl className="px-5">
              {details.map((d) => (
                <div
                  key={d.label}
                  className="flex items-baseline justify-between gap-4 border-t border-line py-2.5 text-sm first:border-t-0"
                >
                  <dt className="text-slate-500">{d.label}</dt>
                  <dd className="truncate font-semibold tabular-nums text-ink">{d.value}</dd>
                </div>
              ))}
            </dl>

            {(repoUrl || liveUrl) && (
              <div className="mt-2 space-y-2 border-t border-line px-5 pt-4">
                {repoUrl && (
                  <Button
                    asChild
                    className="h-10 w-full justify-start gap-3 rounded-lg bg-night text-sm font-semibold text-paper hover:bg-night/90 dark:ring-1 dark:ring-slate-300"
                  >
                    <a href={repoUrl} target="_blank" rel="noopener noreferrer">
                      <Github size={16} aria-hidden="true" /> Repository
                    </a>
                  </Button>
                )}
                {liveUrl && (
                  <Button
                    asChild
                    variant="outline"
                    className="h-10 w-full justify-start gap-3 rounded-lg border-line text-sm font-semibold text-slate-700"
                  >
                    <a href={liveUrl} target="_blank" rel="noopener noreferrer">
                      <Globe size={16} aria-hidden="true" /> Live preview
                    </a>
                  </Button>
                )}
              </div>
            )}
          </Card>
        </div>
      </div>
    </PageContainer>
  );
}
