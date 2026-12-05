"use client";
// register-form.tsx — two-step intake with a live triage preview.
//
// Step 1: the desk officer types what the litigant says, in plain words.
//         The engine's detect() guesses the case type and pulls out numbers as you type.
// Step 2 ("More details"): custody, sentence, flags… pre-filled from the text when possible.
// The preview runs the REAL engine on a copy of today's list, so the slot, room and
// advocate shown are exactly what "Register" will give.

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { CalendarCheck, Check as CheckIcon, ChevronDown, ClipboardPen, Sparkles, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ReasonList, ScoreRing, UrgencyChip } from "@/components/urgency";
import { BUFFER, CASE_TYPES, COURTS, OFFENCES_FOR, caseType, detect, factorsFor, formatTime, gravityPoints, modelOf, offence, plannedMinutes, registerCase, termLabel } from "@/lib/engine";
import type { CaseInput, CaseTypeId, CourtId, Flags } from "@/lib/engine";
import { useDemo } from "@/lib/data/demo";
import { fmtDate, hearingDate, levelLabel, roomName } from "@/lib/present";
import { cn } from "@/lib/utils";

const NO_FLAGS: Flags = { scst: false, bpl: false, woman: false, child: false, senior: false, disability: false };
const FLAG_LABELS: [keyof Flags, string][] = [
  ["scst", "SC/ST"],
  ["bpl", "BPL card"],
  ["woman", "Woman"],
  ["child", "Child"],
  ["senior", "Senior citizen (60+)"],
  ["disability", "Disability"],
];

type NumField = "custodyDays" | "maxSentenceYears" | "ageMonths";

export function RegisterForm() {
  const router = useRouter();
  const { day, clock, court, setCourt, register, setHighlight, can } = useDemo();

  const [text, setText] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [chosenType, setChosenType] = useState<CaseTypeId | null>(null); // null = follow detection
  const [nums, setNums] = useState<Record<NumField, string>>({ custodyDays: "", maxSentenceYears: "", ageMonths: "" });
  const [firstTime, setFirstTime] = useState(false);
  const [deathOrLife, setDeathOrLife] = useState(false);
  const [flags, setFlags] = useState<Flags>(NO_FLAGS);
  const [longHearing, setLongHearing] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [offenceId, setOffenceId] = useState("");
  const [harm, setHarm] = useState<string[]>([]);
  const [proofs, setProofs] = useState<Record<string, string>>({});
  const [celebrate, setCelebrate] = useState<null | { name: string; score: number; slot: string }>(null);

  const detection = useMemo(() => detect(text), [text]);
  const type: CaseTypeId = chosenType ?? detection.type ?? "bail";

  // A number box that's empty uses the number found in the text (if any).
  const numValue = (f: NumField): number => {
    if (nums[f] !== "") return Math.max(0, Number(nums[f]) || 0);
    return detection.extracted[f] ?? 0;
  };

  const id = `DLSA/${COURTS[court].code}/26/${1400 + day.nextIndex}`;
  const input: CaseInput = {
    id,
    name: name.trim() || "New litigant",
    court,
    type,
    custodyDays: numValue("custodyDays"),
    maxSentenceYears: numValue("maxSentenceYears"),
    firstTimeOffender: firstTime,
    punishableByDeathOrLife: deathOrLife,
    ageMonths: numValue("ageMonths"),
    longHearing,
    flags: { ...flags, child: flags.child || type === "juv" },
    filed: day.nextIndex,
    text: text.trim(),
    phone: phone.replace(/\D/g, "").slice(-10) || undefined,
    // Only keep an offence / facts that belong to the chosen case type.
    offence: OFFENCES_FOR[type].includes(offenceId) ? offenceId : undefined,
    harm: harm.filter((h) => factorsFor(type).some((f) => f.id === h)),
    proofs,
  };

  // Run the real engine on a copy of today to preview the result (takes about a millisecond).
  const preview = (() => {
    const after = registerCase(day, input, clock);
    const rec = after.cases.find((c) => c.id === id)!;
    const hearing = after.scheduled.find((h) => h.caseId === id);
    const listed = after.cases.filter((c) => c.status === "listed");
    const rank = listed.slice().sort((a, b) => b.triage.score - a.triage.score).findIndex((c) => c.id === id) + 1;
    return { after, rec, hearing, rank, total: listed.length };
  })();

  function fillExample() {
    setName("Ramesh Majhi");
    setText(
      "My brother has been in jail for 14 months in a theft case. Maximum punishment is 3 years. We are tribal and have a BPL card, we cannot afford a lawyer.",
    );
    setChosenType(null);
    setNums({ custodyDays: "", maxSentenceYears: "", ageMonths: "" });
    setFlags({ ...NO_FLAGS, scst: true, bpl: true });
    setFirstTime(false);
    setDeathOrLife(false);
    setOffenceId("bns-303");
    setHarm([]);
    setMoreOpen(true);
  }

  function submit() {
    if (!text.trim() && !name.trim()) {
      toast.error("Add the litigant's name or a short description first.");
      return;
    }
    register(input);
    const h = preview.hearing;
    const slot = h ? `${formatTime(h.start)} today · ${roomName(court, h.room)} · ${h.advocate}` : `Next date ${fmtDate(hearingDate(preview.after, id))}`;
    toast.success(`Registered ${input.name}: urgency ${preview.rec.triage.score}. ${slot}.`);
    setHighlight(id);
    setCelebrate({ name: input.name, score: preview.rec.triage.score, slot });
    setTimeout(() => router.push("/app/list"), 1300);
  }

  const t = preview.rec.triage;
  const h = preview.hearing;

  return (
    <div className="grid gap-5 lg:grid-cols-[1.25fr_1fr] lg:items-start">
      <div className="space-y-4">
        {/* ---------- Step 1 ---------- */}
        <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-border md:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <span className="grid size-7 place-items-center rounded-full bg-navy text-xs text-gold">1</span>
              What happened? <span className="font-normal text-muted-foreground">(in plain words)</span>
            </h2>
            <Button variant="outline" size="sm" onClick={fillExample}>
              <Wand2 aria-hidden /> Use example
            </Button>
          </div>
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={2000}
            placeholder="e.g. My brother has been in jail for 14 months in a theft case. Maximum punishment is 3 years…"
            className="mt-3 min-h-36 rounded-2xl border-0 bg-secondary/60 p-4 text-base leading-relaxed ring-1 ring-transparent transition focus-visible:bg-white focus-visible:ring-gold/60"
            aria-label="Describe the case in plain words"
          />
          {/* Live detection */}
          <div className="mt-3 flex min-h-7 flex-wrap items-center gap-2 text-sm" aria-live="polite">
            {detection.type ? (
              <>
                <motion.span
                  key={detection.type}
                  initial={{ opacity: 0, scale: 0.7, y: 4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ type: "spring", stiffness: 500, damping: 22 }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-navy px-3 py-1 text-xs font-bold text-white shadow-md shadow-navy/20"
                >
                  <Sparkles className="size-3.5 text-gold" aria-hidden />
                  {caseType(detection.type).name}
                </motion.span>
                <span className="text-xs text-muted-foreground">{detection.confidenceLabel} confidence · matched:</span>
                {detection.matched.map((w, k) => (
                  <motion.span key={w} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * k }}
                    className="rounded-md bg-gold-soft px-1.5 py-0.5 text-xs font-semibold text-gold-ink">
                    {w}
                  </motion.span>
                ))}
                {detection.extracted.custodyDays !== undefined && (
                  <span className="rounded-md bg-secondary px-1.5 py-0.5 text-xs">custody {detection.extracted.custodyDays} days</span>
                )}
                {detection.extracted.maxSentenceYears !== undefined && (
                  <span className="rounded-md bg-secondary px-1.5 py-0.5 text-xs">max sentence {detection.extracted.maxSentenceYears} yrs</span>
                )}
                {detection.extracted.ageMonths !== undefined && (
                  <span className="rounded-md bg-secondary px-1.5 py-0.5 text-xs">pending {detection.extracted.ageMonths} months</span>
                )}
              </>
            ) : (
              <span className="text-xs text-muted-foreground">
                {text.trim() ? "No case type recognised yet: choose one under More details." : "The case type is detected as you type."}
              </span>
            )}
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Field label="Litigant's name">
              <Input value={name} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ramesh Majhi" className="h-10" />
            </Field>
            <Field label="Mobile number (optional: SMS and litigant lookup)">
              <Input value={phone} maxLength={14} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="10-digit mobile" className="h-10" />
            </Field>
            <Field label="Court">
              <select
                value={court}
                onChange={(e) => setCourt(e.target.value as CourtId)}
                className="h-10 w-full rounded-lg border border-input bg-white px-2.5 text-sm"
              >
                {(Object.keys(COURTS) as CourtId[]).map((c) => (
                  <option key={c} value={c}>
                    {COURTS[c].name}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </section>

        {/* ---------- Step 2 ---------- */}
        <section className="rounded-3xl bg-white shadow-sm ring-1 ring-border">
          <button
            type="button"
            onClick={() => setMoreOpen((o) => !o)}
            aria-expanded={moreOpen}
            className="flex w-full items-center justify-between gap-3 p-5 text-left"
          >
            <span className="flex items-center gap-2 text-lg font-bold">
              <span className="grid size-7 place-items-center rounded-full bg-navy text-xs text-gold">2</span>
              More details <span className="text-sm font-normal text-muted-foreground">(optional, improves the score)</span>
            </span>
            <ChevronDown className={cn("size-5 transition-transform", moreOpen && "rotate-180")} aria-hidden />
          </button>
          {moreOpen && (
            <div className="grid gap-4 border-t border-border p-5">
              <Field label="Case type">
                <select
                  value={type}
                  onChange={(e) => setChosenType(e.target.value as CaseTypeId)}
                  className="h-10 w-full rounded-lg border border-input bg-white px-2.5 text-sm"
                >
                  {CASE_TYPES.map((ct) => (
                    <option key={ct.id} value={ct.id}>
                      {ct.name}
                    </option>
                  ))}
                </select>
              </Field>
              <div className="grid gap-3 sm:grid-cols-3">
                <NumberField label="Days in custody" field="custodyDays" nums={nums} setNums={setNums} auto={detection.extracted.custodyDays} />
                <NumberField label="Max sentence (years)" field="maxSentenceYears" nums={nums} setNums={setNums} auto={detection.extracted.maxSentenceYears} />
                <NumberField label="Case pending (months)" field="ageMonths" nums={nums} setNums={setNums} auto={detection.extracted.ageMonths} />
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <Check checked={firstTime} onChange={setFirstTime} label="First-time offender (BNSS 479: one-third rule)" />
                <Check checked={deathOrLife} onChange={setDeathOrLife} label="Offence punishable by death or life imprisonment" />
                <Check checked={longHearing} onChange={setLongHearing} label={`Long hearing expected (${caseType(type).longMin} min)`} />
              </div>
              {OFFENCES_FOR[type].length > 0 && (
                <Field label="Offence charged (Gravity points come from the punishment the law sets)">
                  <select value={OFFENCES_FOR[type].includes(offenceId) ? offenceId : ""} onChange={(e) => setOffenceId(e.target.value)}
                    className="h-10 w-full rounded-lg border border-input bg-white px-2.5 text-sm">
                    <option value="">Not known yet</option>
                    {OFFENCES_FOR[type].map((oid) => {
                      const o = offence(oid)!;
                      return (
                        <option key={oid} value={oid}>
                          {o.act} {o.section}: {o.label} ({o.minYears > 0 ? `${termLabel(o.minYears)} to ` : "up to "}{termLabel(o.maxYears)}) · +{gravityPoints(o)}
                        </option>
                      );
                    })}
                  </select>
                </Field>
              )}
              {factorsFor(type).length > 0 && (
                <fieldset>
                  <legend className="mb-1 text-sm font-medium">What happened (facts courts treat as serious)</legend>
                  <p className="mb-2 text-xs text-muted-foreground">Each fact needs a proof. Without one it counts but is marked &quot;unverified&quot; for the registrar and judge. Who the victim is (rank, wealth) is never scored.</p>
                  <div className="grid gap-2">
                    {factorsFor(type).map((f) => {
                      const on = harm.includes(f.id);
                      return (
                        <div key={f.id} className="rounded-lg border border-border">
                          <label className="flex cursor-pointer items-center gap-2.5 px-3 py-2.5 text-sm hover:bg-secondary/60">
                            <input type="checkbox" checked={on} className="size-4 accent-navy"
                              onChange={(e) => setHarm((h) => (e.target.checked ? [...h, f.id] : h.filter((x) => x !== f.id)))} />
                            <span className="flex-1">{f.label}</span>
                            <span className="text-xs font-bold text-gold-ink">+{f.points}</span>
                          </label>
                          {on && (
                            <div className="border-t border-border px-3 py-2">
                              <Input value={proofs[f.id] ?? ""} maxLength={100} onChange={(e) => setProofs((p) => ({ ...p, [f.id]: e.target.value }))}
                                placeholder={`Proof: ${f.proof} (number or reference)`} className="h-9 text-sm" aria-label={`Proof for: ${f.label}`} />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </fieldset>
              )}
              <fieldset>
                <legend className="mb-2 text-sm font-medium">Litigant</legend>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {FLAG_LABELS.map(([k, label]) => (
                    <Check key={k} checked={flags[k]} onChange={(v) => setFlags((f) => ({ ...f, [k]: v }))} label={label} />
                  ))}
                </div>
              </fieldset>
            </div>
          )}
        </section>
      </div>

      {/* ---------- Live preview ---------- */}
      <aside className="relative overflow-hidden rounded-3xl bg-white p-5 shadow-xl shadow-navy/5 ring-1 ring-border md:p-6 lg:sticky lg:top-24" aria-live="polite">
        <div className="pointer-events-none absolute -top-24 -right-24 size-56 rounded-full bg-[radial-gradient(circle,rgba(224,165,38,0.18),transparent_65%)]" aria-hidden />
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Live triage preview</h2>
          <span className="text-xs text-muted-foreground">Nothing saved until you register</span>
        </div>
        <div className="mt-4 flex items-center gap-4">
          <ScoreRing score={t.score} level={t.level} />
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold">{levelLabel[t.level]}</span>
              <UrgencyChip level={t.level} />
            </div>
            <div className="text-sm text-muted-foreground">
              Rank {preview.rank} of {preview.total} listed cases
            </div>
          </div>
        </div>
        <div className="mt-4">
          <ReasonList reasons={t.reasons} />
        </div>

        {t.bnss479 && t.bnss479.daysLeft <= 60 && (
          <p className="mt-4 rounded-xl border border-gold/50 bg-gold-soft p-3 text-sm text-gold-ink">
            {t.bnss479.daysLeft <= 0
              ? `Eligible under BNSS Section 479 (${t.bnss479.rule === "one-third" ? "first-time offender: one-third" : "half"} of the maximum sentence served). Flag for the undertrial review.`
              : `Becomes eligible under BNSS Section 479 in ${t.bnss479.daysLeft} days.`}
          </p>
        )}
        {t.bnss479Excluded && (
          <p className="mt-4 rounded-xl border border-border bg-secondary p-3 text-sm">
            BNSS Section 479 does not apply: the offence is punishable by death or life imprisonment.
          </p>
        )}

        <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2.5 text-sm">
          <dt className="text-muted-foreground">Case type</dt>
          <dd className="font-semibold">{caseType(type).name}</dd>
          <dt className="text-muted-foreground">Planned time</dt>
          <dd className="font-semibold">
            {plannedMinutes(input, modelOf(day))} min + {BUFFER} min buffer
            <span className="block text-xs font-normal text-muted-foreground">{day.useLearnedDurations ? "learned from past hearings" : "planning table"}</span>
          </dd>
          <dt className="text-muted-foreground">Slot</dt>
          <dd className="font-semibold">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={h ? `${h.start}-${h.room}` : "later"}
                initial={{ opacity: 0, rotateX: -80, y: -6 }}
                animate={{ opacity: 1, rotateX: 0, y: 0 }}
                exit={{ opacity: 0, rotateX: 80, y: 6 }}
                transition={{ duration: 0.35 }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-2.5 py-1 text-white"
              >
                <CalendarCheck className="size-3.5 text-gold" aria-hidden />
                {h ? <>{formatTime(h.start)} today · {roomName(court, h.room)}</> : <>Next date: {fmtDate(hearingDate(preview.after, id))}</>}
              </motion.span>
            </AnimatePresence>
          </dd>
          <dt className="text-muted-foreground">Advocate</dt>
          <dd className="font-semibold">
            {h ? (
              <span className="flex flex-wrap items-center gap-1.5">
                {h.advocate}
                {h.skillMatch ? (
                  <span className="rounded-full bg-ok-soft px-2 py-0.5 text-xs font-bold text-ok">skill match · no clash</span>
                ) : (
                  <span className="rounded-full bg-md-soft px-2 py-0.5 text-xs font-bold text-md">nearest free · no clash</span>
                )}
              </span>
            ) : (
              "Assigned on the next date"
            )}
          </dd>
        </dl>

        <Button onClick={submit} disabled={!can("register")} className="diq-shine mt-6 h-12 w-full rounded-xl bg-navy text-base font-bold" size="lg">
          <ClipboardPen aria-hidden /> Register and re-plan the day
        </Button>
        {!can("register") && <p className="mt-2 text-center text-xs font-semibold text-hi">Read-only in Live mode: sign in as desk or registrar to register.</p>}
        <p className="mt-2 text-center text-xs text-muted-foreground">Case number {id} · decision support only</p>
      </aside>

      <AnimatePresence>
        {celebrate && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 grid place-items-center bg-navy/80 backdrop-blur-sm" role="status" aria-live="assertive">
            <motion.div initial={{ scale: 0.8, y: 20 }} animate={{ scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 300, damping: 20 }}
              className="relative mx-4 w-full max-w-sm rounded-3xl bg-white p-8 text-center shadow-2xl">
              {[0, 1, 2].map((i) => (
                <motion.span key={i} className="absolute top-12 left-1/2 size-16 -translate-x-1/2 rounded-full border-2 border-gold"
                  initial={{ scale: 0.6, opacity: 0.9 }} animate={{ scale: 2.6 + i * 0.6, opacity: 0 }} transition={{ duration: 1.2, delay: 0.1 + i * 0.15 }} />
              ))}
              <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 400, damping: 15, delay: 0.1 }}
                className="relative mx-auto grid size-16 place-items-center rounded-full bg-gold text-navy shadow-lg shadow-gold/40">
                <CheckIcon className="size-8" strokeWidth={3} aria-hidden />
              </motion.span>
              <p className="mt-5 text-xl font-extrabold">Case registered</p>
              <p className="mt-1 text-sm text-muted-foreground">{celebrate.name} · urgency {celebrate.score}</p>
              <p className="mt-3 rounded-xl bg-secondary px-3 py-2 text-sm font-semibold">{celebrate.slot}</p>
              <p className="mt-3 text-xs text-muted-foreground">Opening the cause list…</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="grid gap-1.5 text-sm font-medium">
      {label}
      {children}
    </label>
  );
}

function NumberField({
  label,
  field,
  nums,
  setNums,
  auto,
}: {
  label: string;
  field: NumField;
  nums: Record<NumField, string>;
  setNums: React.Dispatch<React.SetStateAction<Record<NumField, string>>>;
  auto?: number;
}) {
  return (
    <Field label={label}>
      <Input
        type="number"
        min={0}
        inputMode="numeric"
        value={nums[field]}
        placeholder={auto !== undefined ? `${auto} (from text)` : "0"}
        onChange={(e) => setNums((n) => ({ ...n, [field]: e.target.value }))}
        className="h-10"
      />
    </Field>
  );
}

function Check({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border px-3 py-2.5 text-sm hover:bg-secondary/60">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-4 accent-navy" />
      {label}
    </label>
  );
}
