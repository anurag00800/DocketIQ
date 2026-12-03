"use client";
// login-form.tsx — sign in with email + password, a magic link (email), or one click as a judge (read-only).
// Password accounts are created by the administrator in the Supabase dashboard, so signing in
// sends no email (Supabase's free email sender only allows a few emails per hour).
// The landing page's "Who are you?" cards link here with ?as=judge | desk | registrar,
// so the page opens with the right heading and the right option first.
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import { Eye, KeyRound, Mail, MailCheck } from "lucide-react";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { liveConfigured, supabase, withTimeout } from "@/lib/data/live";

type Door = "judge" | "desk" | "registrar" | null;

const HEADINGS: Record<Exclude<Door, null>, { title: string; text: string }> = {
  judge: { title: "Judge login", text: "One click, no account. You see the live cause list read-only, updating in real time." },
  desk: { title: "Legal-aid desk sign-in", text: "Use the email and password the court administrator gave you. The desk can register new cases." },
  registrar: { title: "Registrar sign-in", text: "Use the email and password the court administrator gave you. The registrar manages the whole day." },
};

export function LoginForm() {
  const router = useRouter();
  const as = useSearchParams().get("as");
  const door: Door = as === "judge" || as === "desk" || as === "registrar" ? as : null;
  const staff = door === "desk" || door === "registrar";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [method, setMethod] = useState<"password" | "link">("password");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function sendLink(e: React.FormEvent) {
    e.preventDefault();
    const sb = supabase();
    if (!sb) return;
    setBusy(true);
    setError("");
    try {
      const { error: err } = await withTimeout(
        sb.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: `${window.location.origin}/app/list` } }),
        8000,
        "sending the link",
      );
      if (err) throw err;
      setSent(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function passwordLogin(e: React.FormEvent) {
    e.preventDefault();
    const sb = supabase();
    if (!sb) return;
    setBusy(true);
    setError("");
    try {
      await sb.auth.signOut();
      const { error: err } = await withTimeout(sb.auth.signInWithPassword({ email: email.trim(), password }), 8000, "signing in");
      if (err) throw err;
      try {
        localStorage.setItem("docketiq:mode", "live");
      } catch {
        /* ignore */
      }
      router.push("/app/list");
    } catch (err) {
      const msg = (err as Error).message;
      setError(/invalid login credentials/i.test(msg) ? "Email or password is not right. Check for typos and try again." : msg);
      setBusy(false);
    }
  }

  async function judgeLogin() {
    const sb = supabase();
    if (!sb) return;
    setBusy(true);
    setError("");
    try {
      await sb.auth.signOut();
      const { error: err } = await withTimeout(sb.auth.signInAnonymously(), 8000, "judge login");
      if (err) throw err;
      try {
        localStorage.setItem("docketiq:mode", "live");
      } catch {
        /* ignore */
      }
      router.push("/app/list");
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="relative grid min-h-full place-items-center overflow-hidden bg-navy px-4 py-12">
      <div className="diq-glow pointer-events-none absolute -top-40 -left-32 size-[34rem] rounded-full bg-[radial-gradient(circle,rgba(224,165,38,0.25),transparent_65%)]" aria-hidden />
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 160, damping: 20 }}
        className="relative w-full max-w-md rounded-3xl bg-white p-7 shadow-2xl">
        <Brand />
        <h1 className="mt-6 text-2xl font-extrabold tracking-tight">{door ? HEADINGS[door].title : "Sign in to Live mode"}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{door ? HEADINGS[door].text : "Live mode shares one cause list between every device, updating in real time."}</p>

        {!liveConfigured ? (
          <p className="mt-6 rounded-2xl bg-secondary p-4 text-sm">Live mode is not set up on this build. The demo works fully in Demo mode.</p>
        ) : (
          <>
            {!staff && (
              <>
                <Button onClick={judgeLogin} disabled={busy} className="diq-shine mt-6 h-12 w-full rounded-xl bg-gold text-base font-bold text-navy hover:bg-gold/90">
                  <Eye aria-hidden /> Judge login (read-only, one click)
                </Button>

                <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="h-px flex-1 bg-border" /> or, for the desk and registry <span className="h-px flex-1 bg-border" />
                </div>
              </>
            )}
            {staff && <div className="mt-6" />}

            <div className="relative mb-4 flex rounded-xl bg-secondary p-1 text-sm" role="group" aria-label="Sign-in method">
              {(["password", "link"] as const).map((m) => (
                <button key={m} type="button" onClick={() => { setMethod(m); setError(""); }} aria-pressed={method === m}
                  className={`relative z-10 flex-1 rounded-lg px-3 py-1.5 font-semibold transition-colors ${method === m ? "text-white" : "text-muted-foreground"}`}>
                  {method === m && <motion.span layoutId="login-method" className="absolute inset-0 -z-10 rounded-lg bg-navy" transition={{ type: "spring", stiffness: 500, damping: 35 }} />}
                  {m === "password" ? "Password" : "Email link"}
                </button>
              ))}
            </div>

            {method === "password" ? (
              <form onSubmit={passwordLogin} className="grid gap-3">
                <label className="grid gap-1.5 text-sm font-medium">
                  Work email
                  <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" className="h-11" autoComplete="username" />
                </label>
                <label className="grid gap-1.5 text-sm font-medium">
                  Password
                  <Input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="h-11" autoComplete="current-password" />
                </label>
                <Button type="submit" disabled={busy || !email || !password} className="h-11 rounded-xl bg-navy font-semibold">
                  <KeyRound aria-hidden /> Sign in
                </Button>
                <p className="text-xs text-muted-foreground">Accounts are created by the court administrator. Your role (desk or registrar) comes with your account.</p>
              </form>
            ) : sent ? (
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="rounded-2xl bg-ok-soft p-4 text-sm text-ok">
                <MailCheck className="mb-2 size-6" aria-hidden />
                <b>Check your inbox.</b> We sent a sign-in link to {email}. Open it on this device. (It can take a minute; check spam.)
              </motion.div>
            ) : (
              <form onSubmit={sendLink} className="grid gap-3">
                <label className="grid gap-1.5 text-sm font-medium">
                  Work email
                  <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" className="h-11" autoComplete="email" />
                </label>
                <Button type="submit" disabled={busy || !email} className="h-11 rounded-xl bg-navy font-semibold">
                  <Mail aria-hidden /> Email me a sign-in link
                </Button>
                <p className="text-xs text-muted-foreground">No password. Your role (desk or registrar) is set by the court administrator; everyone else is read-only.</p>
              </form>
            )}

            {staff && (
              <button type="button" onClick={judgeLogin} disabled={busy} className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-gold-ink underline-offset-4 hover:underline">
                <Eye className="size-4" aria-hidden /> Just looking? Judge login (read-only, one click)
              </button>
            )}
          </>
        )}
        {error && <p className="mt-4 rounded-xl bg-hi-soft p-3 text-sm text-hi">{error}</p>}
        <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-navy">
          <button type="button" onClick={() => router.push("/")} className="underline-offset-4 hover:underline">← Home</button>
          <button type="button" onClick={() => router.push("/app/list")} className="underline-offset-4 hover:underline">Open the cause list (Demo mode, no login)</button>
        </div>
      </motion.div>
    </div>
  );
}
