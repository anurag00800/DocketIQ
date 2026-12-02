"use client";
// login-form.tsx — sign in with a magic link (email), or one click as a judge (read-only).
import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { Eye, Mail, MailCheck } from "lucide-react";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { liveConfigured, supabase, withTimeout } from "@/lib/data/live";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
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
        <h1 className="mt-6 text-2xl font-extrabold tracking-tight">Sign in to Live mode</h1>
        <p className="mt-1 text-sm text-muted-foreground">Live mode shares one cause list between every device, updating in real time.</p>

        {!liveConfigured ? (
          <p className="mt-6 rounded-2xl bg-secondary p-4 text-sm">Live mode is not set up on this build. The demo works fully in Demo mode.</p>
        ) : (
          <>
            <Button onClick={judgeLogin} disabled={busy} className="diq-shine mt-6 h-12 w-full rounded-xl bg-gold text-base font-bold text-navy hover:bg-gold/90">
              <Eye aria-hidden /> Judge login (read-only, one click)
            </Button>

            <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" /> or, for the desk and registry <span className="h-px flex-1 bg-border" />
            </div>

            {sent ? (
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
          </>
        )}
        {error && <p className="mt-4 rounded-xl bg-hi-soft p-3 text-sm text-hi">{error}</p>}
        <button type="button" onClick={() => router.push("/app/list")} className="mt-6 text-sm font-semibold text-navy underline-offset-4 hover:underline">
          ← Back to the cause list
        </button>
      </motion.div>
    </div>
  );
}
