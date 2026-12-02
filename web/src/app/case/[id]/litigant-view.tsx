"use client";
// litigant-view.tsx — what the litigant sees on their phone: one big card, Odia first.
import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { motion } from "motion/react";
import { CalendarDays, Clock, FileText, MapPin, Phone, User } from "lucide-react";
import { COURTS, caseType, formatTime } from "@/lib/engine";
import { useDemo } from "@/lib/data/demo";
import { findBySlug, fmtDate, hearingDate, hearingOf, roomName, smsText, whatToBring } from "@/lib/present";
import type { Lang } from "@/lib/present";
import type { CourtId, DayState } from "@/lib/engine";
import { cn } from "@/lib/utils";

const L = {
  od: { title: "ଆପଣଙ୍କ ଶୁଣାଣି", date: "ତାରିଖ", time: "ସମୟ", court: "କୋର୍ଟ", adv: "ଆଇନ ସହାୟତା ଓକିଲ", bring: "ସାଙ୍ଗରେ ଆଣନ୍ତୁ", status: "ସ୍ଥିତି", listed: "ତାଲିକାଭୁକ୍ତ", held: "ଶୁଣାଣି ହୋଇଛି", adjourned: "ସ୍ଥଗିତ", later: "ପରବର୍ତ୍ତୀ ତାରିଖ", tbd: "ଶୀଘ୍ର ଜଣାଯିବ", call: "ଆଇନ ସହାୟତା ଡେସ୍କକୁ କଲ୍ କରନ୍ତୁ", notFound: "ମାମଲା ମିଳିଲା ନାହିଁ", sms: "SMS" },
  en: { title: "Your hearing", date: "Date", time: "Time", court: "Court", adv: "Legal-aid advocate", bring: "Please bring", status: "Status", listed: "Listed", held: "Hearing held", adjourned: "Adjourned", later: "Next date", tbd: "To be assigned", call: "Call the legal-aid desk", notFound: "Case not found", sms: "SMS" },
};

export function LitigantView() {
  const params = useParams<{ id: string }>();
  const { day: current, store } = useDemo();
  const [lang, setLang] = useState<Lang>("od");
  // The case may belong to either court: look in both saved days.
  const snap = store.load();
  const days: DayState[] = snap ? (Object.keys(snap.days) as CourtId[]).map((k) => snap.days[k]) : [current];
  let day = current;
  let c = findBySlug(current, params.id);
  for (const d of days) {
    const found = findBySlug(d, params.id);
    if (found) { day = d; c = found; break; }
  }
  const t = L[lang];
  const od = lang === "od";

  return (
    <div className="mx-auto flex min-h-full w-full max-w-md flex-col px-4 py-5">
      <div className="mb-4 flex items-center justify-between">
        <Link href="/" className="font-extrabold text-navy">Docket<span className="text-gold">IQ</span></Link>
        <div className="flex rounded-lg border border-border bg-white p-0.5 text-sm" role="group" aria-label="Language">
          {(["od", "en"] as Lang[]).map((l) => (
            <button key={l} type="button" onClick={() => setLang(l)} aria-pressed={lang === l}
              className={cn("relative z-10 rounded-md px-3 py-1.5 font-semibold transition-colors", lang === l ? "text-white" : "text-muted-foreground")}>
              {lang === l && <motion.span layoutId="lit-lang" className="absolute inset-0 -z-10 rounded-md bg-navy" transition={{ type: "spring", stiffness: 500, damping: 35 }} />}
              {l === "od" ? <span className="font-odia">ଓଡ଼ିଆ</span> : "English"}
            </button>
          ))}
        </div>
      </div>

      {!c ? (
        <div className="rounded-2xl border border-border bg-white p-6 text-center">
          <p className={cn("text-lg font-bold", od && "font-odia")}>{t.notFound}</p>
          <p className="mt-1 text-sm text-muted-foreground">{params.id}</p>
          <Link href="/app/list" className="mt-4 inline-block text-sm font-semibold text-navy underline">Open the cause list</Link>
        </div>
      ) : (
        <LitigantCard day={day} caseId={c.id} lang={lang} />
      )}
      <p className="mt-6 text-center text-[11px] text-muted-foreground">Simulated demo data · not a court record · SMS is a preview only</p>
    </div>
  );
}

function LitigantCard({ day, caseId, lang }: { day: DayState; caseId: string; lang: Lang }) {
  const c = day.cases.find((x) => x.id === caseId)!;
  const h = hearingOf(day, c.id);
  const t = L[lang];
  const od = lang === "od";
  const cx = COURTS[day.court];
  const date = hearingDate(day, c.id);
  const status = c.status === "held" ? t.held : c.status === "adjourned" ? t.adjourned : h ? t.listed : t.later;

  return (
    <motion.article
      initial={{ opacity: 0, y: 28, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 160, damping: 20 }}
      className={cn("overflow-hidden rounded-3xl bg-white shadow-xl shadow-navy/10 ring-1 ring-border", od && "font-odia")}
    >
      <div className="relative overflow-hidden bg-navy p-6 text-white">
        <div className="pointer-events-none absolute -top-20 -right-16 size-56 rounded-full bg-[radial-gradient(circle,rgba(224,165,38,0.35),transparent_65%)]" aria-hidden />
        <p className="text-sm text-white/70">{t.title}</p>
        <motion.p key={lang} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="tabular relative mt-1 text-5xl font-extrabold tracking-tight">{h ? formatTime(h.start) : fmtDate(date, lang)}</motion.p>
        <p className="mt-1 text-white/85">{h ? fmtDate(date, lang) : t.later}</p>
        <p className="mt-3 text-sm text-white/75">{c.name} · {od ? caseType(c.type).odia : caseType(c.type).name}</p>
        <p className="text-xs text-white/50">{c.id}</p>
      </div>
      <dl className="divide-y divide-border">
        <Row icon={CalendarDays} label={t.date} value={fmtDate(date, lang)} />
        <Row icon={Clock} label={t.time} value={h ? `${formatTime(h.start)} – ${formatTime(h.end)}` : t.tbd} />
        <Row icon={MapPin} label={t.court} value={<>{od ? `${cx.odia} ଜିଲ୍ଲା କୋର୍ଟ` : cx.name}{h && <><br />{roomName(day.court, h.room)}</>}</>} />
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
        <p className="mt-1 text-sm leading-relaxed">{smsText(day, c, lang)}</p>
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
