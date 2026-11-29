"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Power, RefreshCw, SlidersHorizontal, Wrench } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PanelHeader } from "@/components/Panel";
import { adminAction, type AdminActionKey } from "@/lib/actions/admin";
import { cn } from "@/lib/utils";

interface ActionSpec {
  key: AdminActionKey;
  title: string;
  description: string;
  confirmLabel: string;
  confirmWord?: string;
  destructive: boolean;
}

/**
 * Admin system controls. Maintenance mode is reversible, so it is a simple confirm; restarting and
 * shutting down the API interrupt everyone, so they ask for a typed word.
 */
export function ControlPanel({ maintenance }: { maintenance: boolean }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [active, setActive] = useState<ActionSpec | null>(null);

  const specs: Record<AdminActionKey, ActionSpec> = {
    lock: maintenance
      ? {
          key: "lock",
          title: "Turn off maintenance mode?",
          description: "Everyone can use the app again as soon as it is off.",
          confirmLabel: "Turn off",
          destructive: false,
        }
      : {
          key: "lock",
          title: "Turn on maintenance mode?",
          description:
            "While it is on, only administrators can use the app. Everyone else sees a maintenance notice. Their data is not affected.",
          confirmLabel: "Turn on",
          destructive: false,
        },
    restart: {
      key: "restart",
      title: "Restart the API?",
      description:
        "The API stops and the container brings it back in about 20 seconds. Requests during that time fail; nobody is signed out.",
      confirmLabel: "Restart API",
      confirmWord: "restart",
      destructive: true,
    },
    kill: {
      key: "kill",
      title: "Shut down the API?",
      description:
        "The API stays down until someone starts the container again. Nobody, including administrators, can use the app until then.",
      confirmLabel: "Shut down API",
      confirmWord: "shut down",
      destructive: true,
    },
  };

  const run = async (spec: ActionSpec) => {
    setPending(true);
    try {
      const res = await adminAction(spec.key);
      if (res.success) {
        toast.success(res.message);
        setActive(null);
        // Re-render server components (e.g. the maintenance banner in the layout).
        router.refresh();
      } else {
        toast.error(res.message);
      }
    } catch {
      toast.error("The request did not reach the server. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <Card>
      <PanelHeader title="System controls" icon={<SlidersHorizontal size={16} />} />

      <div className="space-y-4 px-5 pb-5">
        {/* Maintenance mode: a state card that turns amber while it is on. */}
        <section
          aria-labelledby="maintenance-heading"
          className={cn(
            "rounded-xl border p-4 transition-colors duration-300",
            maintenance ? "border-amber-200 bg-amber-50" : "border-line bg-slate-50/60",
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3">
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-lg transition-colors duration-300",
                  maintenance ? "bg-amber-100 text-amber-800" : "border border-line bg-white text-slate-500",
                )}
              >
                <Wrench size={16} />
              </span>
              <div className="min-w-0">
                <h3 id="maintenance-heading" className="type-wide text-[0.9375rem] font-bold text-ink">
                  Maintenance mode
                </h3>
                <p className="text-sm text-slate-500">
                  {maintenance ? "Only administrators can use the app right now." : "Everyone can use the app."}
                </p>
              </div>
            </div>
            <span
              className={cn(
                "shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold",
                maintenance ? "bg-amber-100 text-amber-800" : "border border-line bg-white text-slate-600",
              )}
            >
              {maintenance ? "On" : "Off"}
            </span>
          </div>
          <Button
            variant={maintenance ? "default" : "outline"}
            className={cn(
              "mt-4 h-auto min-h-10 w-full whitespace-normal rounded-lg py-2",
              !maintenance && "border-line bg-white",
            )}
            onClick={() => setActive(specs.lock)}
            disabled={pending}
          >
            {maintenance ? "Turn off maintenance mode" : "Turn on maintenance mode"}
          </Button>
        </section>

        {/* Disruptive actions are fenced off in their own zone. */}
        <section aria-labelledby="disruptive-heading" className="overflow-hidden rounded-xl border border-rose-200">
          <h3
            id="disruptive-heading"
            className="flex items-center gap-2 border-b border-rose-100 bg-rose-50/60 px-4 py-2.5 text-sm font-bold text-rose-700 dark:text-rose-300"
          >
            <AlertTriangle size={15} aria-hidden="true" />
            Disruptive actions
          </h3>
          <div className="divide-y divide-rose-100">
            <DangerRow
              icon={<RefreshCw size={15} aria-hidden="true" />}
              label="Restart API"
              consequence="Back in about 20 seconds. Requests in between fail."
              onClick={() => setActive(specs.restart)}
              disabled={pending}
            />
            <DangerRow
              icon={<Power size={15} aria-hidden="true" />}
              label="Shut down API"
              consequence="Stays down until the container is started again."
              onClick={() => setActive(specs.kill)}
              disabled={pending}
            />
          </div>
        </section>
      </div>

      {active && (
        <ConfirmDialog
          open
          onOpenChange={(open) => !open && setActive(null)}
          title={active.title}
          description={active.description}
          confirmLabel={active.confirmLabel}
          confirmWord={active.confirmWord}
          destructive={active.destructive}
          pending={pending}
          onConfirm={() => run(active)}
        />
      )}
    </Card>
  );
}

/** One disruptive action: what happens on the left, the button on the right. */
function DangerRow({
  icon,
  label,
  consequence,
  onClick,
  disabled,
}: {
  icon: React.ReactNode;
  label: string;
  consequence: string;
  onClick: () => void;
  disabled: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
      <p className="min-w-40 flex-1 text-sm text-slate-600">{consequence}</p>
      <Button
        variant="outline"
        className="h-9 shrink-0 gap-2 rounded-lg border-rose-200 bg-white text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-300 dark:hover:text-rose-200"
        onClick={onClick}
        disabled={disabled}
      >
        {icon} {label}
      </Button>
    </div>
  );
}
