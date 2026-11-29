import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { SettingsView } from "@/components/Settings";
import { PageContainer, PageHeader } from "@/components/PageContainer";
import { getCurrentUserServer } from "@/lib/server/data";
import { PAGE_COPY } from "@/lib/page-copy";
import type { SettingsViewProps } from "@/types/user";

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const apiUser = await getCurrentUserServer();

  const userData: SettingsViewProps["user"] = {
    name: apiUser?.name || session.user.username || session.user.name || "User",
    email: apiUser?.email || session.user.email || "",
    role: apiUser?.role || session.user.role || "USER",
    avatar: apiUser?.avatar || session.user.image || null,
    themePreference: apiUser?.themePreference ?? "LIGHT",
    authProvider: apiUser?.authProvider ?? "LOCAL",
  };

  return (
    <PageContainer>
      <PageHeader title={PAGE_COPY.settings.title} description={PAGE_COPY.settings.description} />
      <SettingsView user={userData} />
    </PageContainer>
  );
}
