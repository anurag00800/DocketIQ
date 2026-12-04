// urgency.tsx — the score ring, urgency chip and "why" list, used on several screens.
import type { Level, Reason } from "@/lib/engine";
import { levelLabel, levelShort, levelStyle } from "@/lib/present";
import { cn } from "@/lib/utils";

/** A ring that fills up with the score (0–100) in the urgency colour. */
export function ScoreRing({ score, level, size = 76 }: { score: number; level: Level; size?: number }) {
  const r = (size - 10) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`Urgency score ${score} of 100, ${levelLabel[level]}`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#E6EAF0" strokeWidth={8} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={levelStyle[level].ring}
          strokeWidth={8}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.min(100, score) / 100)}
          style={{ transition: "stroke-dashoffset 0.5s ease" }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        <span className={cn("tabular font-extrabold", size >= 70 ? "text-2xl" : "text-base", levelStyle[level].text)}>{score}</span>
      </div>
    </div>
  );
}

export function UrgencyChip({ level, score, className }: { level: Level; score?: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold whitespace-nowrap", levelStyle[level].chip, className)}>
      {score !== undefined && <span className="tabular">{score}</span>}
      {levelShort[level]}
    </span>
  );
}

/** Every reason with the points it added, so the score can be checked by hand. */
export function ReasonList({ reasons }: { reasons: Reason[] }) {
  return (
    <ul className="flex flex-wrap gap-1.5">
      {reasons.map((r) => (
        <li key={r.text} className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium",
          r.text.includes("(unverified") ? "bg-md-soft text-md ring-1 ring-md/40" : r.text.startsWith("gravity:") ? "bg-gold-soft text-gold-ink" : "bg-secondary")}>
          {r.text}
          <span className={cn("tabular font-bold", r.points > 0 ? "text-navy" : "text-muted-foreground")}>
            {r.points > 0 ? `+${r.points}` : "0"}
          </span>
        </li>
      ))}
    </ul>
  );
}
