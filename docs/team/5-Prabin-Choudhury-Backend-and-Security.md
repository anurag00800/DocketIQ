# Prabin Choudhury
## Your key topic: the backend, database, security and hosting

You answer **"Where is the data stored, who can do what, how is it hosted and tested?"**

> **Your 20-second answer (memorise):**
> "Our backend is Supabase: a PostgreSQL database in Mumbai with the security rules inside the database.
> Judges can only read, the legal-aid desk registers, the registrar re-plans. Every change goes through one
> checked function. The site is hosted on Vercel, updates automatically from GitHub, and has 77 automated tests."

### Words you must know
| Word | Plain meaning |
|---|---|
| **Backend** | The hidden part: stores data and enforces the rules |
| **Supabase** | A ready-made backend service built on PostgreSQL (database + login + realtime) |
| **PostgreSQL** | A well-known, reliable database |
| **RLS (Row Level Security)** | Permission rules *inside* the database, so nobody can skip them |
| **Authentication / authorisation** | Proving who you are / what you're allowed to do |
| **Vercel** | The hosting service where the website lives |
| **CI** | Tests run automatically on every code change (GitHub Actions) |

### Who can do what
| Role | How they sign in | Can do |
|---|---|---|
| Judge / visitor (viewer) | One-click "Judge login" or own email | **Read only** |
| Legal-aid desk | Email + password (account made by admin) | Register cases |
| Registrar | Email + password (account made by admin) | Register, re-plan, outcomes, override, reset |
| Litigant | No login: case number + last 4 phone digits | See **only their own case** |

Only emails the admin puts in the `role_invites` table become desk or registrar. Anyone else is read-only.

### Likely questions
**Q: What's your backend?**
Supabase (PostgreSQL). No separate server: the security rules and two functions live in the database.

**Q: What's the API?**
The website calls `sync_day()` to save the day plan (it checks your role and a version number first) and
`litigant_lookup()` for families (returns one case only if the phone digits match).

**Q: What tables do you have?**
Courts, rooms, advocates; `day_states` (one row per court with today's plan); cases, hearings, outcomes,
duration records, change log; profiles and role invites.

**Q: What if two people save at the same time?**
Each save says "I'm changing version 7". If someone already made version 8, the database says conflict, the
site reloads the newer list, and nobody's change is silently lost.

**Q: How do all screens update live?**
Supabase Realtime pushes every saved change to every open board instantly.

**Q: Where are the secret keys?**
Only the public key is used, kept in a git-ignored file and Vercel settings. The all-powerful service key is never used or stored in code.

**Q: How is it tested?**
77 automated tests (Vitest) for the engine, scoring and scheduling. They also check our pitch numbers never change. They run on every push.

**Q: Can it scale to all of Odisha?**
Each court is planned separately in milliseconds and is one row in the database, so 30 districts is mostly
setup. Vercel and Supabase scale on paid plans. The real work is eCourts integration and training.

**Q: What does it cost?**
Free tiers today. A real rollout would use paid plans.

**Q: Any security weaknesses?** (say this honestly)
Viewers see only the last 4 phone digits on screen, but the full numbers are still downloaded in the background.
Data is simulated, but our next fix is to strip phone numbers from the viewer's copy (DPDP Act 2023).

### Pass the question to
Law, score → **Samriddhi** · Algorithm → **Anurag Pradhan** · Website, offline, duration prediction → **Unnati** · Demo → **Anurag Dandpat**

**Golden rule:** never say "it's 100% secure". Say what we protect and the one gap we know.
