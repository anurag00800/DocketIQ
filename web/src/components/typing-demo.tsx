"use client";
// typing-demo.tsx — "type what happened" demo on the landing page.
// The case type, matched words and scores were computed by the real engine
// (detect + triage) on the server; this component only plays them back.
import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export interface TypingExample {
  text: string;
  typeName: string;
  matched: string[];
  score: number;
  level: "high" | "medium" | "low";
  topReason: string;
}

const RING = { high: "#EA580C", medium: "#D97706", low: "#0284C7" };
const LABEL = { high: "High urgency", medium: "Medium urgency", low: "Routine" };

export function TypingDemo({ examples }: { examples: TypingExample[] }) {
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  const [n, setN] = useState(reduce ? examples[0].text.length : 0);
  const ex = examples[i];
  const done = n >= ex.text.length;

  useEffect(() => {
    if (reduce) return;
    if (!done) {
      const t = setTimeout(() => setN((x) => x + 1), 26);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => {
      setI((x) => (x + 1) % examples.length);
      setN(0);
    }, 3200);
    return () => clearTimeout(t);
  }, [n, done, reduce, examples.length]);

  const r = 30;
  const c = 2 * Math.PI * r;

  return (
    <div className="grid gap-4 rounded-3xl border border-border bg-white p-5 shadow-xl shadow-navy/5 md:grid-cols-[1.4fr_1fr] md:p-6">
      <div>
        <div className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">What happened? (plain words)</div>
        <p className="mt-2 min-h-24 text-lg leading-relaxed text-navy md:text-xl">
          {ex.text.slice(0, n)}
          {!done && <span className="diq-caret ml-0.5 inline-block h-6 w-0.5 translate-y-1 bg-gold" />}
        </p>
        <div className="mt-3 flex min-h-8 flex-wrap items-center gap-2">
          <AnimatePresence>
            {done && (
              <>
                <motion.span key={`t${i}`} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-navy px-3 py-1 text-xs font-bold text-white">
                  <Sparkles className="size-3.5 text-gold" aria-hidden /> {ex.typeName}
                </motion.span>
                {ex.matched.map((w, k) => (
                  <motion.span key={`${i}-${w}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ delay: 0.08 * (k + 1) }}
                    className="rounded-md bg-gold-soft px-1.5 py-0.5 text-xs font-semibold text-gold-ink">
                    {w}
                  </motion.span>
                ))}
              </>
            )}
          </AnimatePresence>
        </div>
      </div>
      <div className="flex flex-col justify-between gap-4 rounded-2xl bg-secondary/70 p-4">
        <div className="flex items-center gap-4">
          <svg width={76} height={76} className="-rotate-90 shrink-0" aria-hidden>
            <circle cx={38} cy={38} r={r} fill="none" stroke="#E2E7EF" strokeWidth={8} />
            <motion.circle cx={38} cy={38} r={r} fill="none" stroke={RING[ex.level]} strokeWidth={8} strokeLinecap="round"
              strokeDasharray={c} initial={false} animate={{ strokeDashoffset: done ? c * (1 - ex.score / 100) : c }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} />
          </svg>
          <div>
            <div className={cn("tabular text-3xl font-extrabold transition-opacity", done ? "opacity-100" : "opacity-20")} style={{ color: RING[ex.level] }}>
              {done ? ex.score : "··"}
            </div>
            <div className="text-sm font-semibold">{done ? LABEL[ex.level] : "Scoring…"}</div>
            <div className="text-xs text-muted-foreground">{done ? ex.topReason : " "}</div>
          </div>
        </div>
        <Link href="/app/register" className="diq-shine inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-navy px-4 text-sm font-bold text-white">
          Try it with your own words <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    </div>
  );
}
