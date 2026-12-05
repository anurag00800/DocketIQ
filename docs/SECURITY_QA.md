# DocketIQ security: two questions and how to answer them

## Question 1: "How are you securing your website right now?"

**30-second answer:**
> "We secure DocketIQ in layers. **Login** is Supabase Auth: passwords are never stored, only bcrypt hashes, and each person gets a role (desk, registrar or judge-viewer). **Database rules** (Row Level Security) are on for every table, so the database itself checks every request. Even if someone hacked our website, the database would still refuse. All changes go through one function that checks the role: the desk can only register, and only the registrar can re-plan. Data is **encrypted**, stored in **India**, and sent only over **HTTPS**. Secret keys are never in our code or GitHub; we checked our whole history. Email notices can only be sent by staff, with a rate limit. Every change is **logged** with who, when and why."

**Then add (shows we keep improving):**
> "We also ran a full 17-point security audit and found two weak spots in our own system. One: someone could guess a litigant's 4-digit code. Two: judges could see phone numbers. We've **built and tested the fixes**, a lockout after 5 wrong tries and hiding phone numbers from viewers, plus browser security headers against script injection and clickjacking. These go live with our next update."

*(Once the update is live and the Supabase step is done, say "…and these are **live now**.")*

| Layer | What protects it |
|---|---|
| Login | Supabase Auth, bcrypt-hashed passwords, roles: desk / registrar / viewer |
| Database | Row Level Security on all 11 tables; every change through one role-checked function |
| Data | Encrypted at rest, stored in Mumbai (India), HTTPS only |
| Secrets | Keys only in git-ignored files and Vercel settings; full git history checked: no leaks |
| Email | Only desk/registrar can send; 10 per 10 minutes |
| Logging | Every change logged with what, from → to, why, who and when |
| Coming next (built and tested) | Lookup lockout after 5 wrong tries · phone numbers hidden from viewers · security headers · size limits |

**If they push "is it hack-proof?":**
> "No system is. We design so that a breach gets as little as possible: the least data for each role, attempt limits, and every action logged. For real government use we'd host on NIC cloud and pass a CERT-In audit."

---

## Question 2: "When you make it real, without Supabase, how will you protect it?"

**Key point:** our security isn't tied to Supabase. Supabase is only a host for **PostgreSQL**. Our real protection (Row Level Security and the role-checked `sync_day` function) is standard PostgreSQL, so it moves unchanged to a government server.

**30-second answer:**
> "Our security lives in PostgreSQL itself, so it moves with us. On a real deployment we'd host on NIC government cloud in a private network, log in through Jan Parichay with OTP, put a firewall and DDoS protection in front, keep keys in a vault, take encrypted daily backups, follow CERT-In rules for logs and incident reporting, and pass a CERT-In security audit before going live. And we'd start with a pilot in one court."

| Layer | How we would protect it |
|---|---|
| **Hosting** | **NIC / MeghRaj government cloud**, data stays in India; the database sits in a **private network** with no direct internet access |
| **Login** | Government single sign-on for officials (**NIC's Jan Parichay**), plus **two-step OTP** for desk and registrar |
| **Network** | **Firewall + WAF** (web application firewall) and **DDoS protection** from NIC; admin access only over **VPN** |
| **Database** | The same **Row Level Security** rules and role-checked functions, least access for each role, **encrypted disks** |
| **Data in transit** | **HTTPS / TLS** everywhere |
| **Secret keys** | Stored in a **key vault**, never in code; rotated regularly |
| **Backups** | Daily encrypted backups + a **disaster recovery** copy in a second data centre |
| **Monitoring** | Central logs and alerts. Follow **CERT-In rules**: report incidents within **6 hours**, keep logs for **180 days** |
| **Audits** | **CERT-In-empanelled** security testing (VAPT) before going live and every year; **STQC** testing; **GIGW** government website guidelines |
| **Privacy law** | **DPDP Act 2023**: collect the minimum, set a retention period, notify of breaches |
| **People** | Staff training, unique accounts (no shared passwords), access removed the day someone leaves |
| **Rollout** | A **3-month pilot** in one court, running beside the manual list, before anyone relies on it |
