"use client";
// app-shell.tsx — the top bar of the app: brand, navigation, court switcher.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { BarChart3, CalendarClock, ClipboardPen, LogIn, LogOut } from "lucide-react";
import { Brand, SiteFooter } from "@/components/brand";
import { COURTS } from "@/lib/engine";
import type { CourtId } from "@/lib/engine";
import { useDemo } from "@/lib/data/demo";
import { ROLE_LABEL, liveConfigured } from "@/lib/data/live";
import { DemoTour } from "@/components/tour";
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
          <div className="ml-auto" />
          <LiveControls />
          <label className="flex items-center gap-2 text-xs text-white/70">
            <span className="hidden xl:inline">Court</span>
            <select
              value={court}
              onChange={(e) => setCourt(e.target.value as CourtId)}
              className="rounded-lg border border-navy-3 bg-navy-2 px-2.5 py-1.5 text-sm font-semibold text-white"
              aria-label="Choose court"
            >
              {(Object.keys(COURTS) as CourtId[]).map((id) => (
                <option key={id} value={id}>
                  {COURTS[id].name.replace(" District Court", "").replace(" (Khurda)", "")}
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
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-5 pb-20">{children}</main>
      <SiteFooter />
      <DemoTour />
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

/** Demo / Live switch, the Live dot, your role, and sign in / out. */
function LiveControls() {
  const { mode, setMode, status, access, email, signOut } = useDemo();
  if (!liveConfigured) return null;
  const dot =
    mode === "demo"
      ? { color: "bg-white/40", label: status === "offline" ? "Offline: Demo mode" : "Demo mode" }
      : status === "live"
        ? { color: "bg-emerald-400", label: "Live" }
        : { color: "bg-amber-400", label: "Connecting…" };
  return (
    <div className="flex items-center gap-2">
      <div className="relative flex rounded-xl bg-white/10 p-0.5 text-xs" role="group" aria-label="Data mode">
        {(["demo", "live"] as const).map((m) => (
          <button key={m} type="button" onClick={() => setMode(m)} aria-pressed={mode === m}
            className={cn("relative z-10 rounded-lg px-2.5 py-1 font-semibold capitalize transition-colors", mode === m ? "text-navy" : "text-white/70 hover:text-white")}>
            {mode === m && <motion.span layoutId="mode-pill" className="absolute inset-0 -z-10 rounded-lg bg-gold" transition={{ type: "spring", stiffness: 500, damping: 35 }} />}
            {m}
          </button>
        ))}
      </div>
      <span className="flex items-center gap-1.5 text-xs text-white/80" title={email ?? dot.label}>
        <span className="relative flex size-2">
          {mode === "live" && status === "live" && <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />}
          <span className={cn("relative inline-flex size-2 rounded-full", dot.color)} />
        </span>
        <span className="hidden xl:inline">{dot.label}</span>
        {mode === "live" && status === "live" && <span className="hidden text-white/50 xl:inline">· {ROLE_LABEL[access]}</span>}
      </span>
      {mode === "live" && (access === "viewer" ? (
        <Link href="/login" className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-gold hover:bg-white/10">
          <LogIn className="size-3.5" aria-hidden /> Sign in
        </Link>
      ) : (
        <button type="button" onClick={() => void signOut()} className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-white/70 hover:bg-white/10 hover:text-white">
          <LogOut className="size-3.5" aria-hidden /> Sign out
        </button>
      ))}
    </div>
  );
}
