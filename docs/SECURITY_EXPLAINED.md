# How we secured DocketIQ (explained simply)

**One line for the teacher:**
> "We protect DocketIQ in layers, like a bank: a **lock** at the door (login), a **guard** inside (database rules for each role), a **safe** (data encrypted, phone numbers hidden), **alarms** (attempt limits) and **CCTV** (every change logged). No system is unhackable, so we make sure that even if someone gets in, they get very little."

> **Status:** ✅ = working on the live website now · 🔧 = built and tested, goes live with the next update (database part after we run migration `0005` in Supabase).

---

## 1. The lock: login ✅
- **Supabase Auth** handles sign-in. The legal-aid desk and the registrar use an email and password; judges use a one-click read-only login.
- **We never store passwords.** Supabase keeps only a scrambled **bcrypt hash**, so even the database owner can't read a password.
- Supabase also slows down repeated wrong logins.

**Say:** *"Passwords are never stored, only bcrypt hashes. Each person gets a role: desk, registrar or viewer."*

## 2. The guard: each role sees and does only what it should ✅
- **Row Level Security (RLS)** is switched on for **all 11 database tables**. The database itself checks every request, even if someone skips our website and calls the database directly.
- Nobody can write to the tables directly. Every change goes through **one database function**, `sync_day()`, which checks the role:
  - **Desk** can only register cases.
  - **Registrar** can re-plan, record outcomes, override and reset.
  - **Viewer (judge)** can only read.
- The role list is **never readable** from the website.

**Say:** *"Security lives inside the database, not just the buttons. Even if someone hacks the website, the database still refuses."*

## 3. The safe: protecting personal data
- ✅ Data is stored in **Mumbai, India** and **encrypted at rest** by Supabase. All traffic uses **HTTPS** (encrypted on the way).
- 🔧 **Phone numbers are hidden from viewers.** A judge sees `98XXXXXXXX`; only the desk and registrar see full numbers and proof references.
- ✅ **Child victims are never named.** The law forbids it (POCSO section 23).

**Say:** *"We give each person the least data they need. A judge doesn't need a litigant's phone number, so they never receive it."*

## 4. The alarms: stopping guessing and spam
- 🔧 **Litigant lookup lock.** A litigant opens their case with the case number + the last 4 digits of their phone. We found that someone could try all 10,000 combinations, so now **5 wrong tries lock that case for 15 minutes**.
- ✅ / 🔧 **Email limit.** Only the desk and registrar can send email notices, at most **10 per 10 minutes**. The limit is now stored in the database, so a server restart can't reset it.
- 🔧 **Size limits.** Every form box has a maximum length, and the database refuses oversized or junk data.

**Say:** *"We found a guessing risk in our own litigant lookup during our audit and fixed it with a lockout."*

## 5. The shield: browser protection (security headers) 🔧
Every page tells the browser:
- **Content-Security-Policy:** run scripts only from our own site and connect only to our database. This blocks injected scripts (**XSS**).
- **X-Frame-Options: DENY:** no other website can hide our page inside theirs (**clickjacking**).
- **HSTS:** always use HTTPS.
- **nosniff, Referrer-Policy, Permissions-Policy:** no file-type tricks, no leaking full URLs, no camera, mic or location access.
- We also hide the "X-Powered-By" header, so attackers don't learn which framework we use.

**Say:** *"We added the standard security headers that stop script injection and clickjacking."*

## 6. Clean inputs: no code injection ✅
- **React** turns everything a user types into plain text before showing it, so typed text can never run as code.
- The **email notice** escapes HTML and removes line breaks. Our automatic tests check that an attacker can't add hidden "Bcc" recipients.
- Database queries use parameters, never pasted text, so **SQL injection** isn't possible.

## 7. Secrets: keys never leak ✅
- Secret keys live only in a local file that git ignores, and in **Vercel's settings**. They are **never in GitHub**.
- We searched **every commit on every branch** for leaked keys and passwords: **none found**.
- The powerful database admin key (service_role) is **never used** in the app.
- The only key the browser sees is Supabase's **publishable** key, which is designed to be public; the database rules protect the data.

## 8. Software hygiene ✅
- `npm audit`: **0 known vulnerabilities**. We upgraded the email library (nodemailer) for a security fix.
- The website runs as a production build: no debug mode, no debug logs.
- **85 automatic tests** run on every change (GitHub Actions).

## 9. The CCTV: everything is logged ✅
- Every re-plan, outcome and override is written to a **change log** with what, from → to, why, who and when.
- Score facts need a **proof number**. Without one, the fact shows as **"unverified"** in amber, so nobody can quietly raise a score.

---

## If the teacher asks…

**"What if someone steals a password?"**
They get only that role's powers, and every action they take is logged with their name. Next step: two-step login (OTP) for staff, which is a switch in Supabase.

**"What if someone hacks the website code?"**
The database rules still apply. A hacked page can't make the database break its own rules.

**"Is it ready for real government use?"**
For a real rollout, we'd:
- host on **NIC / MeitY-approved government cloud**
- pass a **CERT-In-empanelled security audit**
- follow the **DPDP Act 2023** (collect the minimum, set a retention period, report breaches)
- run a 3-month **pilot** beside the manual list.

**"How did you check your own security?"**
We ran a 17-point audit:
- keys, environment variables, admin routes, login and roles
- XSS, rate limits, API endpoints, CORS, headers
- debug mode, dependencies, unused files, exposed files
- the database, password hashing, git history

It found two real issues (the lookup guessing risk and viewers seeing phone numbers), and we fixed both.

**Honest limits (say these before someone else does):**
- No system is unhackable.
- Someone could deliberately lock a litigant's lookup for 15 minutes. That's an annoyance, not a leak, and they can still call the desk.
- Our cases are simulated, and real data would need the government hosting and audit above.
