"use client";
// board.tsx — the cause-list timeline: courtrooms as rows, 10:30 AM–4:30 PM across.
import { useEffect, useRef } from "react";
import { BUFFER, COURTS, DAY_END, DAY_START, LUNCH_END, LUNCH_START, formatTime } from "@/lib/engine";
import type { CaseRecord, DayState, Hearing } from "@/lib/engine";
import { levelStyle, shortTypeName } from "@/lib/present";
import { cn } from "@/lib/utils";

/** Minutes → % across the day. */
const X = (m: number) => ((m - DAY_START) / (DAY_END - DAY_START)) * 100;
const TICKS = Array.from({ length: (DAY_END - DAY_START) / 30 + 1 }, (_, i) => DAY_START + i * 30);
const USABLE = DAY_END - DAY_START - (LUNCH_END - LUNCH_START);

export function Board({
  day,
  clock,
  flash,
  highlight,
  onOpen,
}: {
  day: DayState;
  clock: number;
  flash: string[];
  highlight: string | null;
  onOpen: (id: string) => void;
}) {
  const byId = new Map(day.cases.map((c) => [c.id, c]));
  const rooms = COURTS[day.court].rooms;
  const highlightRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    highlightRef.current?.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" });
  }, [highlight]);

  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-white shadow-xs">
      <div className="min-w-[920px]">
        {/* Time ticks */}
        <div className="grid grid-cols-[148px_1fr] border-b border-border bg-secondary/50">
          <div className="px-3 py-2 text-xs font-bold tracking-wide text-muted-foreground uppercase">Courtroom</div>
          <div className="relative h-8">
            {TICKS.map((m) => (
              <span
                key={m}
                className={cn(
                  "tabular absolute top-2 -translate-x-1/2 text-[11px] text-muted-foreground",
                  m === DAY_START && "translate-x-0",
                  m === DAY_END && "-translate-x-full",
                )}
                style={{ left: `${X(m)}%` }}
              >
                {m % 60 === 0 || m === DAY_START ? formatTime(m).replace(":00", "") : "·"}
              </span>
            ))}
          </div>
        </div>

        <div className="relative">
          {rooms.map((room, i) => {
            const list = day.scheduled.filter((h) => h.room === i);
            const used = list.reduce((s, h) => s + h.end - h.start, 0);
            return (
              <div key={room.name} className="grid grid-cols-[148px_1fr] border-b border-border last:border-b-0">
                <div className="flex flex-col justify-center border-r border-border px-3 py-2">
                  <span className="text-sm font-bold">{room.name}</span>
                  <span className="text-[11px] text-muted-foreground">
                    {list.length} hearings · {Math.round((used / USABLE) * 100)}% used
                  </span>
                </div>
                <div className="relative h-[86px]">
                  {/* half-hour grid lines */}
                  {TICKS.filter((m) => m > DAY_START && m < DAY_END).map((m) => (
                    <span key={m} className="absolute inset-y-0 w-px bg-border/60" style={{ left: `${X(m)}%` }} aria-hidden />
                  ))}
                  <div
                    className="diq-stripes absolute inset-y-0 grid place-items-center bg-secondary text-[10px] font-semibold tracking-wide text-muted-foreground uppercase"
                    style={{ left: `${X(LUNCH_START)}%`, width: `${X(LUNCH_END) - X(LUNCH_START)}%` }}
                  >
                    Lunch
                  </div>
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
                        refCb={highlight === h.caseId ? (el) => { highlightRef.current = el; } : undefined}
                        onOpen={onOpen}
                      />
                    );
                  })}
                </div>
              </div>
            );
          })}
          {/* "Now" line (demo clock) */}
          {clock >= DAY_START && clock <= DAY_END && (
            <div className="pointer-events-none absolute inset-y-0 right-0 left-[148px]" aria-hidden>
              <div className="absolute inset-y-0 w-0.5 bg-gold" style={{ left: `${X(clock)}%` }}>
                <span className="tabular absolute -top-0 left-1 rounded bg-gold px-1 text-[10px] font-bold whitespace-nowrap text-navy">
                  now {formatTime(clock)}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Block({
  h,
  c,
  flash,
  highlighted,
  refCb,
  onOpen,
}: {
  h: Hearing;
  c: CaseRecord;
  flash: boolean;
  highlighted: boolean;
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
  return (
    <button
      ref={refCb}
      type="button"
      onClick={() => onOpen(c.id)}
      title={`${c.name} · ${shortTypeName(c.type)} · ${formatTime(h.start)}–${formatTime(h.end)} · ${h.advocate} · score ${c.triage.score}`}
      className={cn(
        "group absolute top-2 bottom-2 flex overflow-hidden rounded-md text-left transition-[left,width] duration-700 ease-out hover:z-10 hover:shadow-md focus-visible:z-10",
        flash && "diq-flash",
        highlighted && "z-10 ring-2 ring-navy ring-offset-1",
      )}
      style={{ left: `${X(h.start)}%`, width: `${X(h.start + total) - X(h.start)}%` }}
    >
      <span className={cn("flex h-full min-w-0 flex-col justify-center border-l-4 px-1.5 leading-tight", style)} style={{ width: `${(dur / total) * 100}%` }}>
        <span className="truncate text-[11px] font-bold">
          {c.name.split(" ")[0]} · <span className="tabular">{c.triage.score}</span>
        </span>
        <span className="truncate text-[10px] opacity-85">{shortTypeName(c.type)}</span>
        <span className="truncate text-[10px] opacity-75">{h.advocate}</span>
      </span>
      {/* the 5-minute buffer, shown lightly */}
      <span className="h-full flex-1 bg-[repeating-linear-gradient(90deg,#E6EAF0_0_2px,transparent_2px_4px)]" aria-hidden />
    </button>
  );
}
