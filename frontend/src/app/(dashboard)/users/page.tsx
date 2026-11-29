import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { PageContainer, PageHeader } from "@/components/PageContainer";
import { getUsersServer, getProjectsServer } from "@/lib/server/data";
import { UsersTable } from "@/components/projects/UsersTable";
import { UnassignedUsersList } from "@/components/projects/UnassignedUsersList";
import { AddPersonDialog } from "@/components/projects/AddPersonDialog";
import { PAGE_COPY } from "@/lib/page-copy";

export default async function TeamPage({
  searchParams,
}: {
  searchParams: Promise<{ add?: string | string[] }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const userRole = session.user.role || "USER";
  const isAdmin = userRole === "ADMIN";
  // The Overview's "Add person" shortcut links here with ?add=1.
  const openAdd = isAdmin && (await searchParams).add === "1";

  const [users, projects] = await Promise.all([
    getUsersServer(),
    isAdmin ? getProjectsServer() : Promise.resolve([]),
  ]);

  return (
    <PageContainer className="gap-8 pb-20">
      <PageHeader
        title={PAGE_COPY.team.title}
        description={isAdmin ? PAGE_COPY.team.adminDescription : PAGE_COPY.team.memberDescription}
        actions={isAdmin && <AddPersonDialog defaultOpen={openAdd} />}
      />

      {isAdmin && <UnassignedUsersList users={users} projects={projects} />}

      <section className="space-y-4" aria-labelledby="members-heading">
        <h2 id="members-heading" className="type-wide text-[0.9375rem] font-bold text-ink">
          {isAdmin ? "All members" : "My colleagues"}
        </h2>
        <UsersTable initialUsers={users} currentUserRole={userRole} />
      </section>
    </PageContainer>
  );
}
