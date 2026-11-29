"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "@/components/ui/dropdown-menu";
import {
  Search,
  ArrowUpDown,
  ShieldCheck,
  User as UserIcon,
  MoreHorizontal,
  X,
  Briefcase,
  UserMinus,
  Loader2,
  Filter,
  ChevronDown,
} from "lucide-react";
import { User, UsersTableProps } from "@/types/user";
import { useDebounce } from "@/lib/useDebounce";
import { toast } from "sonner";
import { unassignUserAction } from "@/lib/actions/user";

type SortConfig = {
  key: keyof User;
  direction: "ascending" | "descending";
};

type FilterOption = { value: string; label: string };

const ROLE_OPTIONS: FilterOption[] = [
  { value: "ALL", label: "All" },
  { value: "ADMIN", label: "Admin" },
  { value: "USER", label: "User" },
];

const COLUMNS: { key: keyof User; label: string }[] = [
  { key: "name", label: "Name" },
  { key: "email", label: "Email" },
  { key: "role", label: "Role" },
  { key: "project", label: "Assigned project" },
];

/** Project-filter value for users without a project (never a real project name). */
const UNASSIGNED = "__UNASSIGNED__";

function normalizeRole(role: string | undefined): string {
  return (role || "USER").replace("ROLE_", "");
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: FilterOption[];
}) {
  const current = options.find((o) => o.value === value)?.label ?? "All";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          aria-label={`Filter by ${label.toLowerCase()}: ${current}`}
          className={`h-10 rounded-lg gap-2 border-line bg-white text-sm font-semibold ${
            value !== "ALL" ? "border-indigo-200 bg-indigo-50 text-indigo-700" : "text-slate-600"
          }`}
        >
          <Filter size={12} className="opacity-60" />
          {label}: <span className="max-w-32 truncate">{current}</span>
          <ChevronDown size={12} className="opacity-60" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="rounded-xl min-w-44 max-h-72 overflow-y-auto shadow-2xl border-slate-100"
      >
        <DropdownMenuLabel className="text-xs text-slate-500">{label}</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
          {options.map((o) => (
            <DropdownMenuRadioItem key={o.value} value={o.value} className="text-xs font-medium">
              {o.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function UsersTable({ initialUsers, currentUserRole }: UsersTableProps) {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search);
  const [role, setRole] = useState("ALL");
  const [selectedProject, setProject] = useState("ALL");
  const [loadingId, setLoadingId] = useState<number | null>(null);
  const [sort, setSort] = useState<SortConfig>({
    key: "name",
    direction: "ascending",
  });

  const router = useRouter();
  const isAdmin =
    currentUserRole === "ADMIN";

  const projectOptions = useMemo<FilterOption[]>(() => {
    const names = Array.from(
      new Set(initialUsers.map((u) => u.project).filter(Boolean)),
    ).sort((a, b) => a.localeCompare(b));
    const options: FilterOption[] = [
      { value: "ALL", label: "All" },
      ...names.map((name) => ({ value: name, label: name })),
    ];
    if (initialUsers.some((u) => !u.project)) {
      options.push({ value: UNASSIGNED, label: "Unassigned" });
    }
    return options;
  }, [initialUsers]);
  // Fall back to "ALL" if the selected project no longer exists (e.g. after a refresh).
  const project = projectOptions.some((o) => o.value === selectedProject)
    ? selectedProject
    : "ALL";

  const handleUnassign = async (userId: number) => {
    setLoadingId(userId);
    const result = await unassignUserAction(userId);
    setLoadingId(null);
    if (!result.success) {
      toast.error(result.message || "Failed to unassign user");
      return;
    }
    toast.success("User removed from project");
    router.refresh();
  };

  const filteredUsers = useMemo(() => {
    let list = [...initialUsers];
    if (debouncedSearch) {
      const t = debouncedSearch.toLowerCase();
      list = list.filter(
        (u) =>
          (u.name?.toLowerCase() || "").includes(t) ||
          (u.email?.toLowerCase() || "").includes(t),
      );
    }
    if (role !== "ALL") list = list.filter((u) => normalizeRole(u.role) === role);
    if (project === UNASSIGNED) list = list.filter((u) => !u.project);
    else if (project !== "ALL") list = list.filter((u) => u.project === project);

    list.sort((a, b) => {
      const aVal = String(a[sort.key] ?? "");
      const bVal = String(b[sort.key] ?? "");
      return sort.direction === "ascending"
        ? aVal.localeCompare(bVal)
        : bVal.localeCompare(aVal);
    });
    return list;
  }, [initialUsers, debouncedSearch, role, project, sort]);

  const handleSort = (key: keyof User) => {
    setSort((prev) => ({
      key,
      direction:
        prev.key === key && prev.direction === "ascending"
          ? "descending"
          : "ascending",
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row gap-3 justify-between">
        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          <div className="relative w-full lg:w-72 group">
            <Search
              size={14}
              aria-hidden="true"
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors"
            />
            <Input
              aria-label="Search by name or email"
              placeholder="Search by name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 rounded-lg border-line bg-white pl-9 shadow-none"
            />
          </div>
          <FilterSelect
            label="Role"
            value={role}
            onChange={setRole}
            options={ROLE_OPTIONS}
          />
          <FilterSelect
            label="Project"
            value={project}
            onChange={setProject}
            options={projectOptions}
          />
          {(search || role !== "ALL" || project !== "ALL") && (
            <Button
              variant="ghost"
              onClick={() => {
                setSearch("");
                setRole("ALL");
                setProject("ALL");
              }}
              className="h-10 gap-1.5 rounded-lg text-sm text-slate-600 hover:text-ink"
            >
              <X size={14} aria-hidden="true" /> Clear filters
            </Button>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-panel border border-line bg-white">
        <Table>
          <TableHeader className="bg-slate-50/70">
            <TableRow className="border-b border-line hover:bg-transparent">
              {COLUMNS.map((column) => {
                const sorted = sort.key === column.key;
                return (
                  <TableHead
                    key={column.key}
                    scope="col"
                    aria-sort={sorted ? sort.direction : "none"}
                    className="h-11 px-6 text-xs font-semibold text-slate-500"
                  >
                    <button
                      type="button"
                      onClick={() => handleSort(column.key)}
                      className="group inline-flex items-center gap-1 rounded hover:text-slate-800"
                    >
                      {column.label}
                      <ArrowUpDown
                        size={12}
                        aria-hidden="true"
                        className={`transition-opacity ${sorted ? "opacity-100 text-indigo-500" : "opacity-30 group-hover:opacity-60"}`}
                      />
                    </button>
                  </TableHead>
                );
              })}
              {isAdmin && (
                <TableHead scope="col" className="px-6 text-right w-16">
                  <span className="sr-only">Actions</span>
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredUsers.length === 0 && (
              <TableRow className="hover:bg-transparent">
                <TableCell
                  colSpan={isAdmin ? 5 : 4}
                  className="py-10 text-center text-sm text-slate-500"
                >
                  No members match the current filters.
                </TableCell>
              </TableRow>
            )}
            {/* initial={false}: rows only animate when they are added or removed, not when the
                page first replaces its loading skeleton. */}
            <AnimatePresence mode="popLayout" initial={false}>
              {filteredUsers.map((user) => (
                <motion.tr
                  key={user.id}
                  layout
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="group border-b border-line last:border-none transition-colors hover:bg-slate-50/70"
                >
                  <TableCell className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      <div aria-hidden="true" className="flex size-8 items-center justify-center rounded-lg bg-indigo-50 text-xs font-bold text-indigo-700">
                        {user.name ? user.name.slice(0, 2).toUpperCase() : "U"}
                      </div>
                      <span className="font-semibold text-ink">
                        {user.name || "Unknown"}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="py-4 px-6 text-slate-500 text-sm">
                    {user.email}
                  </TableCell>
                  <TableCell className="py-4 px-6">
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                      {user.role?.includes("ADMIN") ? (
                        <ShieldCheck size={12} className="text-indigo-600" aria-hidden="true" />
                      ) : (
                        <UserIcon size={12} aria-hidden="true" />
                      )}
                      {(user.role || "USER").replace("ROLE_", "")}
                    </span>
                  </TableCell>
                  <TableCell className="py-4 px-6">
                    <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                      <Briefcase size={14} className="text-slate-400" aria-hidden="true" />
                      {user.project || <span className="font-medium text-slate-400">Unassigned</span>}
                      {user.projectRole && (
                        <span className="text-xs font-medium text-slate-500 capitalize">
                          {user.projectRole.toLowerCase()}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  {isAdmin && (
                    <TableCell className="py-4 px-6 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Actions for ${user.name || user.email}`}
                            className="h-8 w-8 text-slate-500 hover:text-indigo-600 rounded-lg"
                          >
                            <MoreHorizontal size={14} aria-hidden="true" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          align="end"
                          className="rounded-xl w-48 shadow-2xl border-slate-100"
                        >
                          <DropdownMenuItem
                            className="text-red-600 text-xs font-bold cursor-pointer"
                            onClick={() => handleUnassign(user.id)}
                            disabled={loadingId === user.id || user.projectId == null}
                          >
                            {loadingId === user.id ? (
                              <Loader2
                                size={12}
                                className="animate-spin mr-2"
                              />
                            ) : (
                              <UserMinus size={12} className="mr-2" />
                            )}
                            Remove from Project
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  )}
                </motion.tr>
              ))}
            </AnimatePresence>
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
