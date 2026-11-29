import { Lock, SlidersHorizontal, User } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/PageContainer";
import { LoadingPage, SkeletonLine } from "@/components/skeletons";
import { PAGE_COPY } from "@/lib/page-copy";

const TABS = [
  { label: "Profile", icon: User },
  { label: "Security", icon: Lock },
  { label: "Preferences", icon: SlidersHorizontal },
];

/** Settings: the tabs and form labels are fixed, only your saved details load. */
export default function Loading() {
  return (
    <LoadingPage label="Loading your settings">
      <PageHeader title={PAGE_COPY.settings.title} description={PAGE_COPY.settings.description} />

      <div className="flex flex-col gap-6 lg:flex-row">
        {/* The section tabs as they will look, inert until the page arrives. */}
        <div inert className="flex w-full shrink-0 gap-1 overflow-x-auto scrollbar-hide lg:w-56 lg:flex-col">
          {TABS.map((tab, i) => (
            <span
              key={tab.label}
              className={`flex shrink-0 items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2.5 text-sm font-semibold lg:w-full ${
                i === 0 ? "bg-indigo-50 text-indigo-700" : "text-slate-600"
              }`}
            >
              <tab.icon size={18} aria-hidden="true" />
              {tab.label}
            </span>
          ))}
        </div>

        <div className="min-w-0 flex-1">
          <section className="rounded-panel border border-line bg-white p-6 elevate">
            <p className="type-wide mb-1 text-lg font-bold text-ink">Profile</p>
            <p className="mb-6 text-sm text-slate-500">Your sign-in name, email and picture.</p>

            <div className="max-w-lg space-y-6">
              <div className="flex items-center gap-4">
                <Skeleton className="size-16 shrink-0 rounded-xl" />
                <div className="space-y-2">
                  <Skeleton className="h-8 w-36 rounded-lg" />
                  <Skeleton className="h-3 w-52" />
                </div>
              </div>
              {["Username", "Email"].map((label) => (
                <div key={label} className="space-y-2">
                  <p className="text-sm font-semibold text-slate-700">{label}</p>
                  <Skeleton className="h-10 w-full rounded-lg" />
                  {label === "Username" && <SkeletonLine line="h-4" className="w-72" />}
                </div>
              ))}
              <Skeleton className="h-10 w-36 rounded-lg" />
            </div>
          </section>
        </div>
      </div>
    </LoadingPage>
  );
}
