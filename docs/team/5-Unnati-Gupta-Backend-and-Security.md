# Unnati Gupta
## Your key topic: the backend, database, security and hosting

You answer **"Where is the data stored, who can do what, how is it kept safe, hosted and tested?"**

> **Your 20-second answer (memorise):**
> "Our backend is Supabase: a PostgreSQL database in Mumbai with the security rules inside the database.
> Judges can only read, the legal-aid desk registers, the registrar re-plans. Every change goes through one
> checked function, every screen updates live, and the site is hosted on Vercel with 77 automated tests."

### Words you must know
| Word | Plain meaning |
|---|---|
| **Backend** | The hidden part: stores data and enforces the rules |
| **Database** | An organised store of data in tables (like Excel sheets that link together) |
| **PostgreSQL** | A well-known, reliable database used by banks and governments |
| **Supabase** | A ready-made backend built on PostgreSQL: database + login + live updates |
| **RLS (Row Level Security)** | Permission rules *inside* the database, so nobody can skip them |
| **Authentication / authorisation** | Proving who you are / what you're allowed to do |
| **API / function** | A door the website knocks on to ask the database to do something |
| **Vercel / CI** | Hosting for the website / tests that run automatically on every code change |

### How a save travels (Live mode)
```
 Registrar clicks "Re-plan"  →  engine makes the new day plan (in the browser)
        │  sends it with their login token
        ▼
 Supabase checks:  1. who are you?  (login)
                   2. are you allowed? (role: registrar ✓)
                   3. is your copy up to date? (version number)
        │  all OK
        ▼
 Saved in the  day_states  table  →  Realtime pushes it to every open screen
```

### Who can do what
| Role | How they sign in | Can do |
|---|---|---|
| Judge / visitor (viewer) | One-click "Judge login", or their own email | **Read only** |
| Legal-aid desk | Email + password, account made by our admin | Register cases |
| Registrar | Email + password, account made by our admin | Register, re-plan, outcomes, override, reset |
| Litigant | No login: case number + last 4 phone digits | See **only their own case** |

Only emails our admin puts in the `role_invites` table become desk or registrar. Anyone else is read-only.
Even someone who skips the website and talks to the database directly gets *"forbidden"*.

### The tables (in `supabase/migrations/`)
- **Fixed facts:** courts, rooms, advocates
- **Today's plan:** `day_states`, one row per court with the whole plan + a version number
- **Records:** cases, hearings, outcomes, duration records, change log (for reports and audits)
- **People:** profiles, role invites

### Likely questions
**Q: What's your backend?**
Supabase (PostgreSQL). We don't run our own server: the security rules and two functions live in the database.

**Q: Why no separate server (Node/Express)?**
Less to break and less to secure. Supabase gives us a managed database, login and live updates; the rules sit
next to the data, so they can't be bypassed.

**Q: What's your API?**
Two database functions: `sync_day()` saves the plan after checking role and version, and `litigant_lookup()`
returns one case only if the phone digits match.

**Q: What if two people save at the same time?**
Each save says "I'm changing version 7". If someone already made version 8, the database says conflict, the
site loads the newer list, and nobody's change is silently lost.

**Q: How do all screens update live?**
Supabase Realtime pushes every saved change to every open board instantly.

**Q: What if the internet or database goes down?**
The site switches to Demo mode in about half a second and keeps working from the browser.

**Q: Where are the passwords and keys?**
Passwords are handled by Supabase login (we never see or store them). Only the public key is used, kept in a
git-ignored file and Vercel settings. The all-powerful service key is never used or stored in code.

**Q: How is it hosted and updated?**
Website on Vercel; every push to GitHub runs the tests (CI) and redeploys automatically. Database in Supabase's Mumbai region.

**Q: How is it tested?**
77 automated tests (Vitest) for scoring, scheduling and re-planning. They also check the pitch numbers never change.

**Q: Can it scale to all of Odisha? What does it cost?**
Each court is one row and plans in milliseconds, so 30 districts is mostly setup. Free tiers today; paid plans for a real rollout.

**Q: Any security weakness?** (say this honestly)
On screen, viewers see only the last 4 phone digits, but the full numbers are still downloaded in the background.
The data is simulated, but our next fix is to strip phone numbers from the viewer's copy (DPDP Act 2023).

### Pass the question to
Law, score → **Samriddhi** · Algorithm → **Prabin** · Website, offline, duration prediction → **Anurag Pradhan** · Demo → **Anurag Dandpat**

**Golden rule:** never say "it's 100% secure". Say what we protect and the one gap we know.
