"use client";
// board.tsx — the cause-list timeline: courtrooms as rows, 10:30 AM–4:30 PM across.
// Hearings are animated: when the day is re-planned, each hearing GLIDES to its new
// slot (even into another courtroom), new hearings pop in, and moved ones glow gold.
import { useEffect, useRef } from "react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { Pin } from "lucide-react";
import { BUFFER, COURTS, DAY_END, DAY_START, LUNCH_END, LUNCH_START, formatTime } from "@/lib/engine";
import type { CaseRecord, DayState, Hearing } from "@/lib/engine";
import { levelStyle, shortTypeName } from "@/lib/present";
import { cn } from "@/lib/utils";

/** Minutes → % across the day. */
const X = (m: number) => ((m - DAY_START) / (DAY_END - DAY_START)) * 100;
const TICKS = Array.from({ length: (DAY_END - DAY_START) / 30 + 1 }, (_, i) => DAY_START + i * 30);
const USABLE = DAY_END - DAY_START - (LUNCH_END - LUNCH_START);
const SPRING = { type: "spring" as const, stiffness: 170, damping: 24, mass: 0.9 };

export function Board({
  day,
  clock,
  flash,
  highlight,
  showActual,
  onOpen,
}: {
  day: DayState;
  clock: number;
  flash: string[];
  highlight: string | null;
  showActual: boolean;
  onOpen: (id: string) => void;
}) {
  const byId = new Map(day.cases.map((c) => [c.id, c]));
  const rooms = COURTS[day.court].rooms;
  const highlightRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    highlightRef.current?.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" });
  }, [highlight]);

  return (
    <div className="overflow-x-auto rounded-3xl bg-white shadow-sm ring-1 ring-border">
      <div className="min-w-[920px]">
        {/* Time ticks */}
        <div className="grid grid-cols-[160px_1fr] border-b border-border/70">
          <div className="px-4 py-2.5 text-[11px] font-bold tracking-widest text-muted-foreground uppercase">Courtroom</div>
          <div className="relative h-9">
            {TICKS.map((m) => (
              <span
                key={m}
                className={cn(
                  "tabular absolute top-2.5 -translate-x-1/2 text-[11px] font-medium text-muted-foreground",
                  m === DAY_START && "translate-x-0",
                  m === DAY_END && "-translate-x-full",
                )}
                style={{ left: `${X(m)}%` }}
              >
                {m === DAY_START ? "10:30" : m % 60 === 0 ? formatTime(m).replace(":00", "") : "·"}
              </span>
            ))}
          </div>
        </div>

        <LayoutGroup id={`board-${day.court}`}>
          <div className="relative">
            {rooms.map((room, i) => {
              const list = day.scheduled.filter((h) => h.room === i);
              const used = list.reduce((s, h) => s + h.end - h.start, 0);
              const pct = Math.round((used / USABLE) * 100);
              return (
                <div key={room.name} className="grid grid-cols-[160px_1fr] border-b border-border/60 last:border-b-0">
                  <div className="flex flex-col justify-center gap-1 px-4 py-2">
                    <span className="text-sm font-bold">{room.name}</span>
                    <span className="text-[11px] text-muted-foreground">{room.building}</span>
                    <div className="flex items-center gap-2">
                      <div className="h-1 w-14 overflow-hidden rounded-full bg-secondary">
                        <motion.div className="h-full rounded-full bg-gold" animate={{ width: `${Math.min(100, pct)}%` }} transition={{ duration: 0.8 }} />
                      </div>
                      <span className="tabular text-[10px] text-muted-foreground">{list.length} · {pct}%</span>
                    </div>
                  </div>
                  <div className="relative h-[92px]">
                    {TICKS.filter((m) => m > DAY_START && m < DAY_END).map((m) => (
                      <span key={m} className={cn("absolute inset-y-0 w-px", m % 60 === 0 ? "bg-border/80" : "bg-border/35")} style={{ left: `${X(m)}%` }} aria-hidden />
                    ))}
                    <div
                      className="diq-stripes absolute inset-y-0 grid place-items-center bg-secondary/70 text-[10px] font-semibold tracking-widest text-muted-foreground uppercase"
                      style={{ left: `${X(LUNCH_START)}%`, width: `${X(LUNCH_END) - X(LUNCH_START)}%` }}
                    >
                      Lunch
                    </div>
                    <AnimatePresence>
                      {list.map((h) => {
                        const c = byId.get(h.caseId);
                        if (!c) return null;
                        return (
                          <Block
                            key={h.caseId}
                            h={h}
                            c={c}
                            flash={flash.includes(h.caseId)}
                            highlighted={highlight === h.caseId}
                            showActual={showActual}
                            refCb={highlight === h.caseId ? (el) => { highlightRef.current = el; } : undefined}
                            onOpen={onOpen}
                          />
                        );
                      })}
                    </AnimatePresence>
                  </div>
                </div>
              );
            })}
            {/* "Now" line (demo clock) */}
            {clock >= DAY_START && clock <= DAY_END && (
              <div className="pointer-events-none absolute inset-y-0 right-0 left-[160px]" aria-hidden>
                <motion.div className="absolute inset-y-0 w-0.5 bg-gold shadow-[0_0_12px_rgba(224,165,38,0.8)]" animate={{ left: `${X(clock)}%` }} transition={SPRING}>
                  <span className="absolute top-0 left-1 rounded-md bg-gold px-1.5 py-0.5 text-[10px] font-bold whitespace-nowrap text-navy shadow-sm">
                    now {formatTime(clock)}
                  </span>
                </motion.div>
              </div>
            )}
          </div>
        </LayoutGroup>
      </div>
    </div>
  );
}

function Block({
  h,
  c,
  flash,
  highlighted,
  showActual,
  refCb,
  onOpen,
}: {
  h: Hearing;
  c: CaseRecord;
  flash: boolean;
  highlighted: boolean;
  showActual: boolean;
  refCb?: (el: HTMLButtonElement | null) => void;
  onOpen: (id: string) => void;
}) {
  const dur = h.end - h.start;
  const total = dur + BUFFER;
  const style =
    c.status === "held"
      ? "bg-ok-soft border-ok text-[#14532D]"
      : c.status === "adjourned"
        ? "diq-stripes bg-muted border-muted-foreground/50 text-muted-foreground"
        : levelStyle[c.triage.level].block;
  const actual = showActual && c.status === "held" && c.actualMinutes ? c.actualMinutes : null;

  return (
    <motion.button
      ref={refCb}
      layoutId={c.id}
      layout
      type="button"
      onClick={() => onOpen(c.id)}
      initial={{ opacity: 0, scale: 0.6 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.6 }}
      transition={{ layout: SPRING, opacity: { duration: 0.25 }, scale: { type: "spring", stiffness: 420, damping: 24 } }}
      whileHover={{ y: -2, zIndex: 20 }}
      whileTap={{ scale: 0.97 }}
      title={`${c.name} · ${shortTypeName(c.type)} · ${formatTime(h.start)}–${formatTime(h.end)} · ${h.advocate} · score ${c.triage.score}`}
      className={cn(
        "group absolute top-2 bottom-2 flex overflow-visible rounded-lg text-left shadow-[0_1px_2px_rgba(15,27,51,0.08)] hover:shadow-lg",
        flash && "diq-flash",
        highlighted && "z-10 ring-2 ring-navy ring-offset-2",
      )}
      style={{ left: `${X(h.start)}%`, width: `${X(h.start + total) - X(h.start)}%` }}
    >
      <span className={cn("relative flex h-full min-w-0 flex-col justify-center overflow-hidden rounded-l-lg border-l-4 px-1.5 leading-tight", style)} style={{ width: `${(dur / total) * 100}%` }}>
        <span className="flex items-center gap-1 truncate text-[11px] font-bold">
          {c.pinned && <Pin className="size-3 shrink-0" aria-label="Pinned by the bench" />}
          <span className="truncate">{c.name.split(" ")[0]} · <span className="tabular">{c.triage.score}</span></span>
        </span>
        <span className="truncate text-[10px] opacity-85">{shortTypeName(c.type)}</span>
        <span className="truncate text-[10px] opacity-75">{h.advocate}</span>
      </span>
      {/* the 5-minute buffer, shown lightly */}
      <span className="h-full flex-1 rounded-r-lg bg-[repeating-linear-gradient(90deg,#E6EAF0_0_2px,transparent_2px_4px)]" aria-hidden />
      {/* planned vs actual: a bar under the block, as long as the hearing really took */}
      {actual !== null && (
        <span
          className={cn("absolute -bottom-1.5 left-0 h-1 rounded-full", actual > dur ? "bg-hi-edge" : "bg-ok")}
          style={{ width: `${(actual / total) * 100}%` }}
          title={`Planned ${dur} min · actual ${actual} min`}
          aria-label={`Planned ${dur} minutes, actual ${actual} minutes`}
        />
      )}
    </motion.button>
  );
}
