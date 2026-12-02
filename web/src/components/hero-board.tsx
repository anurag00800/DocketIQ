"use client";
// hero-board.tsx — the living mini cause-list on the landing page.
// It is NOT a drawing: the "before" and "after" plans are computed by the real engine
// (the seeded morning list, then the first hearing overruns by 40 minutes). This loop
// just plays them: hearings drop in, one overruns, the rest glide to their new slots.
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ShieldCheck, Sparkles, Timer } from "lucide-react";
import { cn } from "@/lib/utils";

export interface HeroBlock {
  id: string;
  room: number;
  start: number;
  end: number;
  level: "high" | "medium" | "low";
  first: string;
  score: number;
}

const DAY0 = 630;
const DAY1 = 840; // the morning session (10:30 AM to 2:00 PM), so names are readable
const X = (m: number) => ((m - DAY0) / (DAY1 - DAY0)) * 100;
const COLORS = {
  high: "bg-[#C2410C] text-white",
  medium: "bg-[#F5B53A] text-[#3B2600]",
  low: "bg-[#2563EB] text-white",
};

type Stage = "fill" | "steady" | "overrun" | "done";

export function HeroBoard({
  rooms,
  before,
  after,
  overrunId,
  retimed,
}: {
  rooms: string[];
  before: HeroBlock[];
  after: HeroBlock[];
  overrunId: string;
  retimed: number;
}) {
  const reduce = useReducedMotion();
  const [stage, setStage] = useState<Stage>(reduce ? "done" : "fill");
  const [cycle, setCycle] = useState(0);

  useEffect(() => {
    if (reduce) return;
    const timers = [
      setTimeout(() => setStage("steady"), 1700),
      setTimeout(() => setStage("overrun"), 3300),
      setTimeout(() => setStage("done"), 3900),
      setTimeout(() => {
        setStage("fill");
        setCycle((c) => c + 1);
      }, 8600),
    ];
    return () => timers.forEach(clearTimeout);
  }, [cycle, reduce]);

  const showAfter = stage === "overrun" || stage === "done";
  const blocks = showAfter ? after : before;
  const moved = new Set(after.filter((a) => {
    const b = before.find((x) => x.id === a.id);
    return b && (b.start !== a.start || b.room !== a.room);
  }).map((a) => a.id));

  return (
    <div className="relative">
      <div className="rounded-3xl border border-white/12 bg-white/[0.06] p-4 shadow-2xl shadow-black/30 backdrop-blur-md">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-white/70 uppercase">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
            </span>
            Today&apos;s cause list · engine output
          </div>
          <span className="text-[11px] text-white/50">morning · 10:30 – 2:00</span>
        </div>

        <div className="space-y-2">
          {rooms.map((r, i) => (
            <div key={r} className="grid grid-cols-[64px_1fr] items-center gap-2">
              <span className="truncate text-[11px] font-semibold text-white/70">{r.split(" ·")[0]}</span>
              <div className="relative h-11 overflow-hidden rounded-lg bg-white/[0.05]">
                <div className="absolute inset-y-0 grid place-items-center bg-white/[0.07] text-[9px] tracking-wide text-white/40 uppercase" style={{ left: `${X(810)}%`, width: `${X(840) - X(810)}%` }}>lunch</div>
                <AnimatePresence>
                  {blocks
                    .filter((b) => b.room === i)
                    .map((b, k) => (
                      <motion.div
                        key={`${cycle}-${b.id}`}
                        initial={{ opacity: 0, y: -14, scale: 0.9 }}
                        animate={{ opacity: 1, y: 0, scale: 1, left: `${X(b.start)}%`, width: `${X(b.end) - X(b.start)}%` }}
                        exit={{ opacity: 0 }}
                        transition={{
                          opacity: { delay: stage === "fill" ? k * 0.09 + i * 0.05 : 0, duration: 0.3 },
                          y: { delay: stage === "fill" ? k * 0.09 + i * 0.05 : 0, type: "spring", stiffness: 380, damping: 26 },
                          scale: { delay: stage === "fill" ? k * 0.09 + i * 0.05 : 0, duration: 0.3 },
                          left: { type: "spring", stiffness: 120, damping: 20 },
                          width: { type: "spring", stiffness: 120, damping: 20 },
                        }}
                        className={cn(
                          "absolute top-1 bottom-1 flex items-center overflow-hidden rounded-md px-1.5 text-[10px] font-bold whitespace-nowrap",
                          COLORS[b.level],
                          showAfter && moved.has(b.id) && "ring-2 ring-[#E0A526] ring-offset-1 ring-offset-transparent",
                          showAfter && b.id === overrunId && "ring-2 ring-white",
                        )}
                      >
                        <span className="truncate">{b.first} · {b.score}</span>
                      </motion.div>
                    ))}
                </AnimatePresence>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-3 flex h-8 items-center">
          <AnimatePresence mode="wait">
            {stage === "fill" || stage === "steady" ? (
              <motion.div key="a" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
                className="flex items-center gap-1.5 text-xs text-white/70">
                <Sparkles className="size-3.5 text-[#E0A526]" aria-hidden /> Urgent cases first · skill-matched advocates
              </motion.div>
            ) : (
              <motion.div key="b" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
                className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-1 text-white">
                  <Timer className="size-3.5 text-[#E0A526]" aria-hidden /> First hearing overran +40 min
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/15 px-2 py-1 font-semibold text-emerald-300">
                  <ShieldCheck className="size-3.5" aria-hidden /> {retimed} re-timed · 0 clashes
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
