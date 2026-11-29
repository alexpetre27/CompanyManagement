"use client";
import { ServerCrash } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Error({ reset }: { reset: () => void }) {
  return (
    <div className="flex h-[50vh] flex-col items-center justify-center gap-3 text-center">
      <span aria-hidden="true" className="mb-1 flex size-12 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
        <ServerCrash size={22} />
      </span>
      <h2 className="type-wide text-xl font-bold text-ink">The backend is not responding</h2>
      <p className="max-w-md text-sm text-slate-500">Check that the backend server is running, then try again.</p>
      <Button onClick={() => reset()} className="mt-2 h-10 rounded-lg px-5">
        Try again
      </Button>
    </div>
  );
}
