// notify.ts: the browser side of "Email the notice". It calls our own server route /api/notify,
// passing the signed-in user's login token so the server can check their role.
import { supabase } from "./live";

export interface NotifyResult {
  ok: boolean;
  error?: string;
}

export async function emailNotice(to: string, caseId: string, od: string, en: string): Promise<NotifyResult> {
  const sb = supabase();
  const token = sb ? (await sb.auth.getSession()).data.session?.access_token : undefined;
  if (!token) return { ok: false, error: "Sign in as the legal-aid desk or registrar (Live mode) to send real emails." };
  try {
    const res = await fetch("/api/notify", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ to, caseId, od, en }),
    });
    const data = (await res.json().catch(() => ({}))) as NotifyResult;
    return res.ok && data.ok ? { ok: true } : { ok: false, error: data.error ?? `Email failed (${res.status}).` };
  } catch {
    return { ok: false, error: "No internet connection: the email could not be sent." };
  }
}
