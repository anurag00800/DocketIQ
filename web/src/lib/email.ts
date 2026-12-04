// email.ts: the hearing notice sent by email (the free alternative to SMS).
//
// Plain English:
//  • SMTP is the system email uses to send mail. It sends EMAIL, never SMS.
//  • Real SMS in India needs DLT registration and costs money per message, so DocketIQ sends the
//    same notice by email instead, in Odia and English.
//  • This file only BUILDS the email. The server route /api/notify sends it, and only for a
//    signed-in legal-aid desk or registrar.

/** Longest notice text we accept, per language (an SMS-sized message is far shorter). */
export const MAX_NOTICE_CHARS = 600;

/** A simple, strict email check: one address, no spaces, no line breaks, a dot in the domain. */
export function isValidEmail(v: string): boolean {
  if (v.length > 254) return false;
  return /^[^\s@<>()",;:\\[\]]+@[^\s@<>()",;:\\[\]]+\.[A-Za-z]{2,}$/.test(v);
}

/** Remove line breaks and control characters, then cut to a safe length. */
export function cleanLine(v: string, max: number): string {
  return v.replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, max);
}

export interface NoticeInput {
  caseId: string;
  od: string;
  en: string;
}

export interface Notice {
  subject: string;
  text: string;
  html: string;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);

/** Build the email: Odia first, then English, then an honest "demo" footer. */
export function buildNotice(input: NoticeInput): Notice {
  const caseId = cleanLine(input.caseId, 40);
  const od = cleanLine(input.od, MAX_NOTICE_CHARS);
  const en = cleanLine(input.en, MAX_NOTICE_CHARS);
  const footer = "DocketIQ demo (SOA TechXpress 2026, TX-LAW-01). The case in this message is simulated, not a court record.";
  const subject = `Hearing notice · ${caseId} · DocketIQ`;
  const text = `${od}\n\n${en}\n\n--\n${footer}\n`;
  const html = `<div style="font-family:Arial,sans-serif;max-width:560px;color:#14213D">
<div style="background:#0F1B33;color:#fff;padding:14px 18px;border-radius:12px 12px 0 0;font-weight:bold">DocketIQ · Hearing notice</div>
<div style="border:1px solid #DFE3EA;border-top:0;padding:18px;border-radius:0 0 12px 12px">
<p style="font-family:'Noto Sans Oriya',Arial,sans-serif;font-size:16px;line-height:1.6;margin:0 0 14px">${esc(od)}</p>
<p style="font-size:15px;line-height:1.6;margin:0 0 14px">${esc(en)}</p>
<p style="font-size:12px;color:#5E6B82;margin:0">${esc(footer)}</p>
</div></div>`;
  return { subject, text, html };
}
