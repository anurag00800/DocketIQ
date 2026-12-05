// /api/notify: sends the hearing notice by EMAIL through SMTP (runs on the server, never in the browser).
//
// Plain English:
//  1. The browser sends: the recipient's email, the case number and the notice text (Odia + English),
//     plus the signed-in user's Supabase login token.
//  2. We check the token with Supabase and read the user's role. Only the legal-aid DESK or the
//     REGISTRAR may send. Judges (viewers), anonymous visitors and Demo mode can't, so nobody can
//     use our email account to spam people.
//  3. A small limit stops even a staff account from sending too many emails in a short time.
//  4. The SMTP login (host, user, password) lives only in server environment variables
//     (web/.env.local and Vercel settings). It is never sent to the browser and never committed.

import nodemailer from "nodemailer";
import { createClient } from "@supabase/supabase-js";
import { buildNotice, isValidEmail } from "@/lib/email";

const SUPA_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPA_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** At most this many emails per user in the time window below. */
const LIMIT = 10;
const WINDOW_MS = 10 * 60 * 1000;
const sent = new Map<string, number[]>();

function smtpConfig() {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) return null;
  const port = Number(process.env.SMTP_PORT ?? 465);
  return { host, port, secure: port === 465, auth: { user, pass }, from: process.env.MAIL_FROM || `DocketIQ <${user}>` };
}

const fail = (status: number, error: string) => Response.json({ ok: false, error }, { status });

/** Only our own website may call this (blocks other sites posting from a visitor's browser). */
function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // same-origin fetches from some browsers, and server-side calls
  try {
    return new URL(origin).host === new URL(request.url).host || new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return fail(403, "Requests from other websites are not allowed.");
  if (Number(request.headers.get("content-length") ?? 0) > 8000) return fail(413, "Request too large.");
  const smtp = smtpConfig();
  if (!smtp) return fail(503, "Email is not set up on this server yet (SMTP settings missing).");
  if (!SUPA_URL || !SUPA_KEY) return fail(503, "Live mode is not set up, so senders can't be checked.");

  // 1. Who is asking?
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return fail(401, "Sign in as the legal-aid desk or registrar to send emails.");
  const sb = createClient(SUPA_URL, SUPA_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data: u, error: authError } = await sb.auth.getUser(token);
  if (authError || !u.user || u.user.is_anonymous) return fail(401, "Sign in as the legal-aid desk or registrar to send emails.");
  const { data: profile } = await sb.from("profiles").select("role").eq("user_id", u.user.id).maybeSingle();
  if (profile?.role !== "desk" && profile?.role !== "registrar") return fail(403, "Only the legal-aid desk or registrar can send emails.");

  // 2. Not too many, too fast. Counted in the database (notify_log, migration 0005) so the limit
  //    survives server restarts; the in-memory count is a backup if that table doesn't exist yet.
  const now = Date.now();
  const recent = (sent.get(u.user.id) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= LIMIT) return fail(429, "Too many emails in a short time. Please wait a few minutes.");
  const since = new Date(now - WINDOW_MS).toISOString();
  const { count: dbCount, error: logError } = await sb
    .from("notify_log").select("id", { count: "exact", head: true }).eq("user_id", u.user.id).gte("at", since);
  if (!logError && (dbCount ?? 0) >= LIMIT) return fail(429, "Too many emails in a short time. Please wait a few minutes.");

  // 3. Check what to send.
  let body: { to?: unknown; caseId?: unknown; od?: unknown; en?: unknown };
  try {
    body = await request.json();
  } catch {
    return fail(400, "Bad request.");
  }
  const to = typeof body.to === "string" ? body.to.trim() : "";
  if (!isValidEmail(to)) return fail(400, "Please enter one valid email address.");
  if (typeof body.caseId !== "string" || typeof body.od !== "string" || typeof body.en !== "string") return fail(400, "Bad request.");
  const notice = buildNotice({ caseId: body.caseId, od: body.od, en: body.en });

  // 4. Send it.
  try {
    const transport = nodemailer.createTransport({ host: smtp.host, port: smtp.port, secure: smtp.secure, auth: smtp.auth });
    await transport.sendMail({ from: smtp.from, to, subject: notice.subject, text: notice.text, html: notice.html });
  } catch (e) {
    console.error("notify: SMTP send failed", (e as Error).message);
    return fail(502, "The email server refused the message. Check the SMTP settings.");
  }
  recent.push(now);
  sent.set(u.user.id, recent);
  if (!logError) await sb.from("notify_log").insert({ user_id: u.user.id });
  return Response.json({ ok: true });
}
