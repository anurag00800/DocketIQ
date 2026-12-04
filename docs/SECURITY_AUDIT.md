# DocketIQ security audit (5 Dec 2026)

We went through a 17-point website security checklist. For each point: what we found, and what we did.
✅ = fine or fixed · 🟡 = fixed in code, needs one step in a dashboard · 📝 = for a real government rollout.

| # | Check | Status | What we found / did |
|---|---|---|---|
| 1 | **Hide API keys** | ✅ | No secret key is anywhere in the code or the git history (we searched every branch and commit for Supabase secret/service keys, JWTs, GitHub/AWS keys, private keys and SMTP passwords). The only Supabase key in the browser is the **publishable** key, which is designed to be public; the database rules protect the data. The admin (service_role) key is never used. |
| 2 | **Environment variables** | ✅ | Keys live only in `web/.env.local` (git-ignored) and in Vercel settings. SMTP settings have no `NEXT_PUBLIC_` prefix, so they never reach the browser. The example file has placeholders only. |
| 3 | **Protect admin routes** | ✅ | There are no hidden admin pages. Every change goes through one database function, `sync_day()`, which checks the user's role. The desk can only register, and only the registrar can re-plan, record outcomes, override or reset. |
| 4 | **Proper login, users see only what they should** | 🟡 | Login is Supabase Auth, with roles desk / registrar / viewer. **Found:** the one-click judge login could read the full day plan, including litigants' phone numbers. **Fixed:** migration `0005` gives viewers a copy with phone numbers and proof references hidden; only the desk and registrar get full records. |
| 5 | **Sanitize forms, stop XSS** | ✅ | React escapes every value it shows, so typed text can't run as code. There is no `innerHTML` with user data (the only `dangerouslySetInnerHTML` is our own fixed SEO data). The email notice escapes HTML and strips line breaks (tested). **Added:** length limits on every form field and CSV import, plus server-side size checks in `sync_day()`. The new Content-Security-Policy blocks scripts from other sites. |
| 6 | **Rate limiting** | 🟡 | **Found:** the litigant lookup (case number + last 4 digits) had no limit. Case numbers run in order, so someone could try all 10,000 combinations. **Fixed:** after 5 wrong tries a case is locked for 15 minutes, and the lookup no longer returns the full phone number. Email notices: 10 per user per 10 minutes, now stored in the database. Supabase also limits sign-in attempts. |
| 7 | **Secure API endpoints** | ✅ | Our one server route, `/api/notify`, requires a signed-in desk or registrar (the token is checked with Supabase), validates the email address, limits the request size and rate, and now rejects calls from other websites. |
| 8 | **CORS** | ✅ | Our API sends no CORS headers, so browsers block other websites from calling it. We also added an Origin check. Supabase only answers requests carrying our project's key, and its rules still apply. |
| 9 | **Security headers** | ✅ | **Added:** Content-Security-Policy, HSTS (always HTTPS), X-Frame-Options DENY (no clickjacking), nosniff, Referrer-Policy, Permissions-Policy (no camera, mic or location) and Cross-Origin-Opener-Policy. Removed the `X-Powered-By: Next.js` header. Tested on every page with no errors. |
| 10 | **Debug mode off** | ✅ | Vercel runs the production build (no debug tools, no source maps in the browser). There are no `console.log` lines in the website code. Server errors log only a short message, never keys. |
| 11 | **Update dependencies** | ✅ | `npm audit`: **0 known vulnerabilities**. We upgraded nodemailer earlier for a security fix. We did not jump major versions (Motion 15, TypeScript 7) during the evaluation, because they can break features; we'll do that after testing. |
| 12 | **Remove what we don't need** | ✅ | Every package in `package.json` is used. Five unused starter images from the Next.js template (`public/*.svg`) can be deleted; they are harmless static images. |
| 13 | **Exposed files** | ✅ | `public/` holds only images, the explainer video, the service worker and a sample CSV of simulated cases. No `.env`, backup or database files are tracked by git. |
| 14 | **Secure the database** | ✅ | Row Level Security is on for **all tables**. There are no insert/update/delete grants; all writes go through `sync_day()`, which checks the role and version. Database functions are pinned to the `public` schema (`search_path`). The role list (`role_invites`) is never readable from the website. Data is stored in Mumbai, India, encrypted at rest by Supabase. |
| 15 | **Hash passwords** | ✅ | We never store passwords. Supabase Auth stores only salted **bcrypt** hashes. |
| 16 | **Git history leaks** | ✅ | We searched the full history of every branch: no real keys or passwords, only `xxxxxx` placeholders. |
| 17 | **Full audit** | ✅ | This document, plus 85 automatic tests and a production build check. |

## Steps the team must do (dashboards, about 10 minutes)
1. **Supabase → SQL Editor:** paste and run `supabase/migrations/0005_hardening.sql` (safe to run more than once). It switches on the viewer masking, the litigant lookup lock and the email log.
   *The website code works before and after you run it.*
2. **Supabase → Authentication → Providers / Policies:** turn on **leaked-password protection**, and set a minimum password length of 10 or more.
3. **Supabase → Authentication → MFA:** turn on two-step login (TOTP) for desk and registrar accounts.
4. **Vercel → Firewall:** turn on **Bot protection** (free).

## 📝 For a real government rollout
- Host on **NIC / MeitY-empanelled cloud**.
- Pass a **CERT-In-empanelled security audit**.
- Follow the **DPDP Act 2023**: collect the minimum, set a retention period, and report breaches.
- Add an access log of who viewed which case.

## Honest limits
- Someone can deliberately lock a litigant's lookup for 15 minutes by typing wrong digits 5 times. That's an annoyance, not a data leak, and the litigant can still call the desk.
- The CSP allows inline scripts (`'unsafe-inline'`) because Next.js needs them without per-request nonces. External scripts are still blocked.
- No system is unhackable. We design so that a breach leaks as little as possible and every change is logged.
