import Link from "next/link";
import type { ProjectMember } from "@/types/project";
import { Users } from "lucide-react";
import { PanelHeader, panelLinkClass } from "@/components/Panel";

/** "DEVELOPER" -> "Developer". */
function roleLabel(role: string | null | undefined): string {
  if (!role) return "Member";
  const r = role.replace(/^ROLE_/, "").toLowerCase();
  return r.charAt(0).toUpperCase() + r.slice(1);
}

export function TeamList({
  team,
  manageHref,
}: {
  team: ProjectMember[];
  manageHref?: string;
}) {
  return (
    <>
      <PanelHeader
        title="Team members"
        icon={<Users size={16} />}
        action={
          manageHref && (
            <Link href={manageHref} className={panelLinkClass}>
              Manage team
            </Link>
          )
        }
      />

      <div className="px-5">
        {team.length > 0 ? (
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {team.map((member) => (
              <li key={member.id} className="flex items-center gap-3 rounded-xl border border-line px-3 py-2.5">
                <span
                  aria-hidden="true"
                  className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-xs font-bold uppercase text-indigo-700"
                >
                  {(member.name || "?").substring(0, 2)}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-ink">{member.name}</span>
                  <span className="block text-xs text-slate-500">{roleLabel(member.role)}</span>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-500">Nobody is on this project yet.</p>
        )}
      </div>
    </>
  );
}
