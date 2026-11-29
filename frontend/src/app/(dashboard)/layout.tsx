export const runtime = "nodejs";

import { Wrench } from "lucide-react";
import { Sidebar } from "@/components/Sidebar";
import { ViewerProvider } from "@/components/ViewerContext";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { getCurrentUserServer, getMaintenanceMode } from "@/lib/server/data";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const userRole = session.user.role || "USER";
  // getCurrentUserServer is cached per request (the root layout already called it for the theme),
  // and unlike the session it reflects a rename or a new avatar straight away.
  const [maintenance, me] = await Promise.all([getMaintenanceMode(), getCurrentUserServer()]);
  const name = me?.name || session.user.username || session.user.name || "";
  const avatar = me?.avatar || session.user.image || null;

  return (
    <div className="flex h-screen w-full bg-app overflow-hidden antialiased">
      <Sidebar role={userRole} name={name} avatar={avatar} />
      <main className="flex-1 overflow-y-auto p-4 pt-20 md:p-6 md:pt-22 lg:px-10 lg:py-9 scrollbar-hide">
        <div className="mx-auto w-full max-w-7xl">
          {maintenance && (
            <div
              role="status"
              className="mb-6 flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800"
            >
              <Wrench size={16} className="shrink-0" aria-hidden="true" />
              {userRole === "ADMIN"
                ? "Maintenance mode is on: only administrators can use the system. Turn it off from the Admin panel."
                : "The system is under maintenance. Your data is safe and will be available again shortly."}
            </div>
          )}
          <ViewerProvider value={{ isAdmin: userRole === "ADMIN", name }}>{children}</ViewerProvider>
        </div>
      </main>
    </div>
  );
}
