"use client";

import { motion } from "framer-motion";
import { Input } from "@/components/ui/input";
import { Search, X, LayoutGrid, List } from "lucide-react";
import { ProjectsToolbarProps } from "@/types/project";

const FILTERS = [
  { value: "ALL", label: "All" },
  { value: "ACTIVE", label: "Active" },
  { value: "ON_HOLD", label: "On hold" },
  { value: "COMPLETED", label: "Completed" },
];

export function ProjectsToolbar({
  searchTerm,
  setSearchTerm,
  filterStatus,
  setFilterStatus,
  viewMode,
  setViewMode,
}: ProjectsToolbarProps) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-line bg-white p-1.5 md:flex-row md:gap-3">
      <div className="relative flex-1 w-full md:w-auto group">
        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors">
          <Search size={17} aria-hidden="true" />
        </div>
        <Input
          aria-label="Search projects"
          placeholder="Search projects..."
          className="h-10 rounded-lg border-none bg-transparent pl-10 pr-9 text-sm font-medium shadow-none placeholder:text-slate-500 focus-visible:ring-2 focus-visible:ring-indigo-100"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        {searchTerm && (
          <button
            type="button"
            onClick={() => setSearchTerm("")}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-slate-500 hover:text-slate-700"
          >
            <X size={14} aria-hidden="true" />
          </button>
        )}
      </div>

      <div
        role="group"
        aria-label="Filter by status"
        className="flex w-full overflow-x-auto rounded-lg bg-slate-100 p-1 scrollbar-hide md:w-auto"
      >
        {FILTERS.map((filter) => {
          const isActive = filterStatus === filter.value;
          return (
            <button
              key={filter.value}
              type="button"
              aria-pressed={isActive}
              onClick={() => setFilterStatus(filter.value)}
              className={`relative z-10 whitespace-nowrap rounded-md px-3.5 py-1.5 text-sm font-semibold transition-colors ${
                isActive ? "text-indigo-700" : "text-slate-600 hover:text-ink"
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="activeFilter"
                  className="absolute inset-0 -z-10 rounded-md border border-line bg-white"
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                />
              )}
              {filter.label}
            </button>
          );
        })}
      </div>

      <div
        role="group"
        aria-label="Layout"
        className="hidden gap-1 border-l border-line pl-3 pr-1 md:flex"
      >
        <button
          type="button"
          aria-label="Grid view"
          aria-pressed={viewMode === "grid"}
          onClick={() => setViewMode("grid")}
          className={`rounded-lg p-2 transition-colors ${
            viewMode === "grid"
              ? "text-indigo-600 bg-indigo-50"
              : "text-slate-500 hover:bg-slate-100 hover:text-ink"
          }`}
        >
          <LayoutGrid size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="List view"
          aria-pressed={viewMode === "list"}
          onClick={() => setViewMode("list")}
          className={`rounded-lg p-2 transition-colors ${
            viewMode === "list"
              ? "text-indigo-600 bg-indigo-50"
              : "text-slate-500 hover:bg-slate-100 hover:text-ink"
          }`}
        >
          <List size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
