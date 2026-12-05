"use client";
// litigant-view.tsx — what the litigant sees on their phone: one big card, Odia first.
// To protect privacy, the card opens only with the case number + the last 4 digits of the
// mobile number registered with the case (a one-time SMS code is planned). In Live mode the
// check happens inside the database (litigant_lookup); otherwise against this device's demo data.
import { use, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { browser } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { CalendarDays, Clock, FileText, KeyRound, MapPin, Phone, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { COURTS, addWorkdays, caseType, formatTime } from "@/lib/engine";
import type { CaseRecord, CourtId } from "@/lib/engine";
import { liveConfigured, lookupLitigant } from "@/lib/data/live";
import { localStore } from "@/lib/data/store";
import { fmtDate, hearingDate, hearingOf, roomName, smsFor, today, whatToBring } from "@/lib/present";
import type { HearingView, Lang } from "@/lib/present";
import { cn } from "@/lib/utils";

const L = {
  od: { title: "ଆପଣଙ୍କ ଶୁଣାଣି", date: "ତାରିଖ", time: "ସମୟ", court: "କୋର୍ଟ", adv: "ଆଇନ ସହାୟତା ଓକିଲ", bring: "ସାଙ୍ଗରେ ଆଣନ୍ତୁ", status: "ସ୍ଥିତି", listed: "ତାଲିକାଭୁକ୍ତ", held: "ଶୁଣାଣି ହୋଇଛି", adjourned: "ସ୍ଥଗିତ", absent: "ଆପଣଙ୍କ ମାମଲା ଡକାଯାଇଥିଲା, ଆପଣ ଉପସ୍ଥିତ ନଥିଲେ। କୋର୍ଟ କର୍ମଚାରୀଙ୍କୁ ଜଣାନ୍ତୁ।", later: "ପରବର୍ତ୍ତୀ ତାରିଖ", tbd: "ଶୀଘ୍ର ଜଣାଯିବ", call: "ଆଇନ ସହାୟତା ଡେସ୍କକୁ କଲ୍ କରନ୍ତୁ", sms: "SMS", gate: "ଆପଣଙ୍କ ମୋବାଇଲ୍ ନମ୍ବରର ଶେଷ 4 ଅଙ୍କ ଲେଖନ୍ତୁ", open: "ଦେଖନ୍ତୁ", nomatch: "ମେଳ ଖାଉନାହିଁ। ଦୟାକରି ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।", locked: "ବହୁତ ଥର ଭୁଲ ଚେଷ୍ଟା ହୋଇଛି। 15 ମିନିଟ ପରେ ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।" },
  en: { title: "Your hearing", date: "Date", time: "Time", court: "Court", adv: "Legal-aid advocate", bring: "Please bring", status: "Status", listed: "Listed", held: "Hearing held", adjourned: "Adjourned", absent: "Your case was called while you were away. Please tell the court staff you have arrived.", later: "Next date", tbd: "To be assigned", call: "Call the legal-aid desk", sms: "SMS", gate: "Enter the last 4 digits of the mobile number registered with your case", open: "Show my hearing", nomatch: "That doesn't match. Please try again.", locked: "Too many wrong tries for this case. For safety it is locked for 15 minutes." },
};

interface CaseView {
  court: CourtId;
  c: CaseRecord;
  hearing?: HearingView;
  date: Date;
}

/** Look in this device's demo data (both courts). */
function findLocal(caseId: string, last4: string): CaseView | null {
  const snap = localStore.load();
  if (!snap) return null;
  for (const court of Object.keys(snap.days) as CourtId[]) {
    const day = snap.days[court];
    const c = day.cases.find((x) => x.id === caseId);
    if (c && c.phone && c.phone.slice(-4) === last4) {
      return { court, c, hearing: hearingOf(day, c.id), date: hearingDate(day, c.id) };
    }
  }
  return null;
}

export function LitigantView() {
  use(browser("Reads the case from this device or the live database."));
  const params = useParams<{ id: string }>();
  const caseId = params.id.replaceAll("-", "/");
  const [lang, setLang] = useState<Lang>("od");
  const [digits, setDigits] = useState("");
  const [view, setView] = useState<CaseView | null>(null);
  const [error, setError] = useState(false);
  const [locked, setLocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const t = L[lang];
  const od = lang === "od";

  async function open(e: React.FormEvent) {
    e.preventDefault();
    if (digits.length !== 4) return;
    setBusy(true);
    setError(false);
    setLocked(false);
    let found: CaseView | null = null;
    if (liveConfigured) {
      try {
        const r = await lookupLitigant(caseId, digits);
        if (r) {
          found = {
            court: r.court,
            c: r.case,
            hearing: r.hearing ? { room: r.hearing.room_idx, start: r.hearing.start_min, end: r.hearing.end_min, advocate: r.hearing.advocate } : undefined,
            date: r.workdaysAhead ? addWorkdays(today(), r.workdaysAhead) : today(),
          };
        }
      } catch (e) {
        // Locked after 5 wrong tries (stops anyone guessing all 10,000 combinations).
        if (/too many attempts/i.test((e as Error)?.message ?? "")) {
          setLocked(true);
          setBusy(false);
          return;
        }
        /* offline: try this device below */
      }
    }
    found ??= findLocal(caseId, digits);
    setView(found);
    setError(!found);
    setBusy(false);
  }

  return (
    <div className="mx-auto flex min-h-full w-full max-w-md flex-col px-4 py-5">
      <div className="mb-4 flex items-center justify-between">
        <Link href="/" className="font-extrabold text-navy">Docket<span className="text-gold">IQ</span></Link>
        <div className="relative flex rounded-lg bg-white p-0.5 text-sm ring-1 ring-border" role="group" aria-label="Language">
          {(["od", "en"] as Lang[]).map((l) => (
            <button key={l} type="button" onClick={() => setLang(l)} aria-pressed={lang === l}
              className={cn("relative z-10 rounded-md px-3 py-1.5 font-semibold transition-colors", lang === l ? "text-white" : "text-muted-foreground")}>
              {lang === l && <motion.span layoutId="lit-lang" className="absolute inset-0 -z-10 rounded-md bg-navy" transition={{ type: "spring", stiffness: 500, damping: 35 }} />}
              {l === "od" ? <span className="font-odia">ଓଡ଼ିଆ</span> : "English"}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {!view ? (
          <motion.form key="gate" onSubmit={open} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}
            className={cn("rounded-3xl bg-white p-6 shadow-xl shadow-navy/10 ring-1 ring-border", od && "font-odia")}>
            <span className="grid size-12 place-items-center rounded-2xl bg-navy text-gold"><KeyRound className="size-6" aria-hidden /></span>
            <p className="mt-4 text-xs text-muted-foreground">{caseId}</p>
            <h1 className="mt-1 text-xl font-extrabold">{t.title}</h1>
            <label className="mt-4 grid gap-2 text-sm font-medium">
              {t.gate}
              <Input value={digits} onChange={(e) => setDigits(e.target.value.replace(/\D/g, "").slice(0, 4))} inputMode="numeric" autoComplete="off"
                placeholder="• • • •" className="tabular h-14 text-center text-2xl tracking-[0.6em]" autoFocus aria-label="Last 4 digits of mobile number" />
            </label>
            {(error || locked) && <p className="mt-3 rounded-xl bg-hi-soft p-3 text-sm text-hi">{locked ? t.locked : t.nomatch}</p>}
            <Button type="submit" disabled={digits.length !== 4 || busy} className="diq-shine mt-4 h-12 w-full rounded-xl bg-navy text-base font-bold">{t.open}</Button>
            <p className="mt-3 text-center text-[11px] text-muted-foreground">Privacy: only your own case is shown. One-time SMS code (OTP): planned.</p>
          </motion.form>
        ) : (
          <LitigantCard key="card" view={view} lang={lang} />
        )}
      </AnimatePresence>
      <p className="mt-6 text-center text-[11px] text-muted-foreground">Simulated demo data · not a court record · SMS is a preview only</p>
    </div>
  );
}

function LitigantCard({ view, lang }: { view: CaseView; lang: Lang }) {
  const { court, c, hearing: h, date } = view;
  const t = L[lang];
  const od = lang === "od";
  const cx = COURTS[court];
  const status = c.status === "held" ? t.held : c.status === "adjourned" ? t.adjourned : c.status === "absent" ? t.absent : h ? t.listed : t.later;

  return (
    <motion.article
      initial={{ opacity: 0, y: 28, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 160, damping: 20 }}
      className={cn("overflow-hidden rounded-3xl bg-white shadow-xl shadow-navy/10 ring-1 ring-border", od && "font-odia")}
    >
      <div className="relative overflow-hidden bg-navy p-6 text-white">
        <div className="pointer-events-none absolute -top-20 -right-16 size-56 rounded-full bg-[radial-gradient(circle,rgba(224,165,38,0.35),transparent_65%)]" aria-hidden />
        <p className="relative text-sm text-white/70">{t.title}</p>
        <motion.p key={lang} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="tabular relative mt-1 text-5xl font-extrabold tracking-tight">
          {h ? formatTime(h.start) : fmtDate(date, lang)}
        </motion.p>
        <p className="relative mt-1 text-white/85">{h ? fmtDate(date, lang) : t.later}</p>
        <p className="relative mt-3 text-sm text-white/75">{c.name} · {od ? caseType(c.type).odia : caseType(c.type).name}</p>
        <p className="relative text-xs text-white/50">{c.id}</p>
      </div>
      <dl className="divide-y divide-border">
        <Row icon={CalendarDays} label={t.date} value={fmtDate(date, lang)} />
        <Row icon={Clock} label={t.time} value={h ? `${formatTime(h.start)} – ${formatTime(h.end)}` : t.tbd} />
        <Row icon={MapPin} label={t.court} value={<>{od ? `${cx.odia} ଜିଲ୍ଲା କୋର୍ଟ` : cx.name}{h && <><br />{roomName(court, h.room)}</>}</>} />
        <Row icon={User} label={t.adv} value={h?.advocate ?? t.tbd} />
        <Row icon={FileText} label={t.status} value={status} />
      </dl>
      <div className="border-t border-border p-5">
        <h2 className="text-sm font-bold">{t.bring}</h2>
        <ul className="mt-2 space-y-1.5 text-sm">
          {whatToBring(c).map((b) => (
            <li key={b.en} className="flex gap-2"><span className="text-gold">●</span>{od ? b.od : b.en}</li>
          ))}
        </ul>
      </div>
      <div className="border-t border-border bg-secondary/60 p-5">
        <p className="text-[11px] font-bold text-muted-foreground uppercase">{t.sms}</p>
        <p className="mt-1 text-sm leading-relaxed">{smsFor(court, c, h, date, lang)}</p>
      </div>
      <div className="p-5 pt-0">
        <a href="tel:15100" className="diq-shine mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gold font-bold text-navy">
          <Phone className="size-4" aria-hidden /> {t.call} · 15100
        </a>
      </div>
    </motion.article>
  );
}

function Row({ icon: Icon, label, value }: { icon: typeof Clock; label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 px-5 py-3.5">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
      <dt className="w-28 shrink-0 text-sm text-muted-foreground">{label}</dt>
      <dd className="text-sm font-semibold">{value}</dd>
    </div>
  );
}
