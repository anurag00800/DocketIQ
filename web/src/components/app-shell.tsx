"use client";
// app-shell.tsx — the top bar of the app: brand, navigation, court switcher.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { BarChart3, CalendarClock, ClipboardPen } from "lucide-react";
import { Brand, SiteFooter } from "@/components/brand";
import { COURTS } from "@/lib/engine";
import type { CourtId } from "@/lib/engine";
import { useDemo } from "@/lib/data/demo";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/app/register", label: "Register", icon: ClipboardPen },
  { href: "/app/list", label: "Cause list", icon: CalendarClock },
  { href: "/app/insights", label: "Insights", icon: BarChart3 },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { court, setCourt } = useDemo();
  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-30 bg-navy/95 text-white shadow-lg shadow-navy/10 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2.5">
          <Brand dark />
          <nav className="ml-2 hidden items-center gap-1 md:flex" aria-label="Main">
            {NAV.map((n) => (
              <NavLink key={n.href} {...n} active={path === n.href} />
            ))}
          </nav>
          <label className="ml-auto flex items-center gap-2 text-xs text-white/70">
            <span className="hidden sm:inline">Court</span>
            <select
              value={court}
              onChange={(e) => setCourt(e.target.value as CourtId)}
              className="rounded-lg border border-navy-3 bg-navy-2 px-2.5 py-1.5 text-sm font-semibold text-white"
              aria-label="Choose court"
            >
              {(Object.keys(COURTS) as CourtId[]).map((id) => (
                <option key={id} value={id}>
                  {COURTS[id].name.replace(" District Court", "")}
                </option>
              ))}
            </select>
          </label>
        </div>
        {/* Phone navigation */}
        <nav className="flex border-t border-white/10 md:hidden" aria-label="Main (mobile)">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={cn(
                "flex flex-1 items-center justify-center gap-1.5 border-b-2 py-2.5 text-sm font-semibold",
                path === n.href ? "border-gold text-white" : "border-transparent text-white/65",
              )}
            >
              <n.icon className="size-4" aria-hidden />
              {n.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5">{children}</main>
      <SiteFooter />
    </div>
  );
}

function NavLink({ href, label, icon: Icon, active }: (typeof NAV)[number] & { active: boolean }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors",
        active ? "text-white" : "text-white/65 hover:text-white",
      )}
    >
      {active && (
        <motion.span layoutId="nav-pill" className="absolute inset-0 -z-0 rounded-xl bg-white/12 ring-1 ring-white/15" transition={{ type: "spring", stiffness: 420, damping: 34 }}>
          <span className="absolute inset-x-3 -bottom-[7px] h-0.5 rounded-full bg-gold" />
        </motion.span>
      )}
      <Icon className={cn("relative size-4", active && "text-gold")} aria-hidden />
      <span className="relative">{label}</span>
    </Link>
  );
}

/** Shown for a split second while the demo loads from storage. */
export function AppSkeleton() {
  return (
    <div className="flex min-h-full flex-col">
      <div className="h-[52px] bg-navy" />
      <div className="mx-auto w-full max-w-7xl flex-1 space-y-4 px-4 py-5">
        <div className="h-8 w-72 animate-pulse rounded-lg bg-muted" />
        <div className="h-24 animate-pulse rounded-2xl bg-muted" />
        <div className="h-72 animate-pulse rounded-2xl bg-muted" />
      </div>
    </div>
  );
}
