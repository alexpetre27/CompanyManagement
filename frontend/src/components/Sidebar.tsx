"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  Briefcase,
  Users,
  LogOut,
  Settings,
  Activity,
  ShieldCheck,
  Menu,
  X,
  type LucideIcon,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { BrandMark, BrandName } from "@/components/BrandMark";
import { cn } from "@/lib/utils";

interface SidebarProps {
  role?: string;
  /** Display name and avatar of the signed-in user, for the footer. */
  name?: string;
  avatar?: string | null;
}

interface MenuItem {
  icon: LucideIcon;
  label: string;
  href: string;
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <BrandMark className={compact ? "size-7" : "size-9"} />
      <BrandName className={compact ? "text-[0.9375rem]" : "text-lg"} />
    </div>
  );
}

function NavLink({
  item,
  pathname,
  scope,
  onNavigate,
  onTint = false,
}: {
  item: MenuItem;
  pathname: string;
  /** Separates the sheet's and the sidebar's highlight, so each slides only within itself. */
  scope: string;
  onNavigate?: () => void;
  /** The link sits on the tinted admin group, so its active state is a raised white chip. */
  onTint?: boolean;
}) {
  // Sub-pages (e.g. /projects/3) keep their section highlighted; "/" only matches itself.
  const isActive =
    pathname === item.href || (item.href !== "/" && pathname.startsWith(`${item.href}/`));
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
        isActive
          ? "font-bold text-indigo-700"
          : cn("font-semibold text-slate-600 hover:text-ink", onTint ? "hover:bg-white/60" : "hover:bg-slate-100"),
      )}
    >
      {/* Where you are: a highlight with a short brand-gradient bar on its leading edge.
          It is one shared element, so it slides from the old page's link to the new one. */}
      {isActive && (
        <motion.span
          layoutId={`${scope}-nav-active`}
          aria-hidden="true"
          transition={{ type: "spring", stiffness: 520, damping: 42 }}
          className={cn("absolute inset-0 rounded-lg", onTint ? "bg-white elevate" : "bg-indigo-50")}
        >
          <span className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-brand" />
        </motion.span>
      )}
      <item.icon
        size={18}
        aria-hidden="true"
        className={cn("relative", isActive ? "text-indigo-600" : "text-slate-400 group-hover:text-slate-600")}
      />
      <span className="relative">{item.label}</span>
    </Link>
  );
}

function NavLinks({
  main,
  admin,
  personal,
  pathname,
  scope,
  onNavigate,
}: {
  main: MenuItem[];
  admin: MenuItem[];
  personal: MenuItem[];
  pathname: string;
  scope: string;
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label="Main" className="flex flex-1 flex-col gap-6 overflow-y-auto px-4 py-2">
      <ul className="space-y-0.5">
        {main.map((item) => (
          <li key={item.href}>
            <NavLink item={item} pathname={pathname} scope={scope} onNavigate={onNavigate} />
          </li>
        ))}
      </ul>

      {/* Admin tools get their own tinted group, so it is obvious at a glance which
          parts of the app only administrators see. */}
      {admin.length > 0 && (
        <div className="rounded-xl border border-indigo-100 bg-linear-to-br from-indigo-50/80 to-violet-50/80 p-1.5">
          <p
            id="nav-admin"
            className="flex items-center gap-1.5 px-2.5 pt-1.5 pb-2 text-xs font-bold text-indigo-700"
          >
            <ShieldCheck size={14} aria-hidden="true" />
            Administration
          </p>
          <ul aria-labelledby="nav-admin" className="space-y-0.5">
            {admin.map((item) => (
              <li key={item.href}>
                <NavLink item={item} pathname={pathname} scope={scope} onNavigate={onNavigate} onTint />
              </li>
            ))}
          </ul>
        </div>
      )}

      <ul className="mt-auto space-y-0.5">
        {personal.map((item) => (
          <li key={item.href}>
            <NavLink item={item} pathname={pathname} scope={scope} onNavigate={onNavigate} />
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Who is signed in, with sign out next to it. */
function UserFooter({ name, avatar, isAdmin }: { name?: string; avatar?: string | null; isAdmin: boolean }) {
  const displayName = name || "Signed in";
  return (
    <div className="flex items-center gap-3 border-t border-line px-5 py-4">
      <Avatar className="size-9 rounded-lg">
        {avatar && <AvatarImage src={avatar} alt="" className="object-cover" />}
        <AvatarFallback className="rounded-lg bg-brand text-sm font-bold text-white">
          {displayName.charAt(0).toUpperCase()}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1 leading-tight">
        <p className="truncate text-sm font-semibold text-ink">{displayName}</p>
        <p className="flex items-center gap-1 text-xs text-slate-500">
          {isAdmin && <ShieldCheck size={12} aria-hidden="true" className="text-indigo-600" />}
          {isAdmin ? "Administrator" : "Member"}
        </p>
      </div>
      <button
        type="button"
        onClick={() => signOut({ callbackUrl: "/login" })}
        aria-label="Sign out"
        title="Sign out"
        className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600"
      >
        <LogOut size={18} aria-hidden="true" />
      </button>
    </div>
  );
}

export function Sidebar({ role, name, avatar }: SidebarProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const isAdmin = role === "ADMIN" || role === "ROLE_ADMIN";

  const main: MenuItem[] = [
    { icon: LayoutDashboard, label: "Overview", href: "/" },
    { icon: Briefcase, label: "Projects", href: "/projects" },
    { icon: Users, label: "Team", href: "/users" },
  ];
  const admin: MenuItem[] = isAdmin
    ? [
        { icon: ShieldCheck, label: "Admin panel", href: "/admin" },
        { icon: Activity, label: "System status", href: "/status" },
      ]
    : [];
  const personal: MenuItem[] = [{ icon: Settings, label: "Settings", href: "/settings" }];

  return (
    <>
      {/* Phones and tablets: a top bar whose menu opens as a modal sheet (focus is trapped,
          Escape and the overlay close it, focus returns to the menu button). */}
      <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
        <header className="lg:hidden fixed top-0 left-0 right-0 z-60 flex h-16 items-center gap-3 border-b border-line bg-white/90 px-4 backdrop-blur-md">
          <DialogPrimitive.Trigger
            aria-label="Open menu"
            className="rounded-lg p-2 text-slate-600 transition-colors hover:bg-slate-100"
          >
            <Menu size={22} aria-hidden="true" />
          </DialogPrimitive.Trigger>
          <Brand compact />
        </header>

        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-70 bg-night/40 lg:hidden" />
          <DialogPrimitive.Content
            aria-describedby={undefined}
            className="fixed top-0 left-0 z-80 flex h-dvh w-70 max-w-[85vw] flex-col border-r border-line bg-white lg:hidden data-[state=open]:animate-in data-[state=open]:slide-in-from-left data-[state=closed]:animate-out data-[state=closed]:slide-out-to-left duration-200"
          >
            <div className="flex items-center justify-between px-6 py-6">
              <DialogPrimitive.Title asChild>
                <div>
                  <Brand />
                  <span className="sr-only">Menu</span>
                </div>
              </DialogPrimitive.Title>
              <DialogPrimitive.Close
                aria-label="Close menu"
                className="-mr-2 rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={20} aria-hidden="true" />
              </DialogPrimitive.Close>
            </div>
            <NavLinks
              main={main}
              admin={admin}
              personal={personal}
              pathname={pathname}
              scope="sheet"
              onNavigate={() => setOpen(false)}
            />
            <UserFooter name={name} avatar={avatar} isAdmin={isAdmin} />
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      {/* Desktop: a permanent sidebar. */}
      <aside className="hidden lg:flex sticky top-0 z-40 h-screen w-66 shrink-0 flex-col border-r border-line bg-white">
        <div className="px-6 pt-7 pb-6">
          <Brand />
        </div>
        <NavLinks main={main} admin={admin} personal={personal} pathname={pathname} scope="sidebar" />
        <UserFooter name={name} avatar={avatar} isAdmin={isAdmin} />
      </aside>
    </>
  );
}
