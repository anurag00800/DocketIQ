# Round 1: easy technical questions, with simple answers

**For every team member.** Each answer is 2–3 short sentences. Learn the **bold line** and say
the rest in your own words. If you don't know something, say: *"I don't know that detail, but
here's what it does…"*. Never make up an answer.

---

## ⭐ The 5 questions you MUST prepare

### 1. What problem are you solving?

**"Legal aid in Odisha's district courts is allocated by hand, and cause lists ignore how long
hearings really take."** So urgent cases, like an undertrial who's already eligible for release,
get lost in the queue, and courtrooms are idle in the morning and overloaded in the afternoon.
The people who suffer most are SC/ST and BPL families, women and children.

### 2. Why is your solution better than existing solutions?

**"Existing tools publish cause lists, but as far as we know none of them scores legal-aid
urgency or plans around lawyers' skills and real hearing times."** eCourts shows case status and
lists; DocketIQ decides the *order*: urgent cases first, no lawyer double-booked, and a one-click
fix when a hearing runs late. On our simulated day, urgent cases waited 3.9 hours → 0.5 hours.

### 3. How does your technology work?

**"Five steps: Register, Triage, Schedule, Re-plan, Track."** The desk types a case in plain
words; the engine gives it a 0–100 urgency score with reasons; then it books the earliest slot
where a free courtroom and a skill-matched lawyer meet. If something goes wrong, one click
re-plans the rest of the day.

### 4. Can you demonstrate a working prototype?

**"Yes, it's live right now at docket-iq-psi.vercel.app."** Open it, press *Start the 90-second
demo*, and every step has a "Do it for me" button. It even works with the Wi-Fi off.

### 5. What is your individual contribution?

**Each person fills this in for themselves** (see section 3). Be specific: say *one thing you
did* and *one thing you learned*.

---

## 1. About the technology

### 6. Why did you choose these technologies?

**"They're free, widely used, and fast to build with."** Next.js and TypeScript for the website,
because TypeScript catches mistakes before they reach a courtroom. Supabase gives us a real
database with login and security, and Vercel puts it online for free.

### 7. What is the role of AI in your project?

**"We deliberately don't use a black-box AI to rank cases. In a court, every decision must be
explainable."** The urgency score is a transparent checklist of rules. The data-science part is
*duration prediction*: the system learns how long each type of hearing really takes from past
hearings (median and 90th percentile). Case-type detection uses keywords, and we show which
words matched.

### 8. Did you use AI tools to build it?

**"Yes, we used an AI coding assistant to help write code, like most developers today."** But we
designed the rules, checked every number, and 77 automatic tests prove the engine does what we
say. We understand what every part does and why.

### 9. What language is it written in?

**"TypeScript,"** which is JavaScript with type checking. The website and the engine both use it,
so it's one language everywhere.

### 10. Where is the data stored?

**"Two modes."** Demo mode saves in the browser itself, so it works offline. Live mode saves in a
Supabase database (PostgreSQL) in Mumbai, and every screen updates within a second.

### 11. Is it a mobile app or a website?

**"A website that can also be installed like an app."** It works on laptops, phones and
projectors, and phones can "Add to Home screen".

### 12. How do you know it works correctly?

**"77 automatic tests run every time we change the code."** For example: a lawyer is never in two
rooms at once, no hearing crosses lunch, and our pitch numbers never change by accident.

---

## 2. Reliability, security and the real world

### 13. What happens if your application fails?

**"It's built not to fail during a hearing."** After one visit, it works with no internet. If the
database goes down, it switches to offline mode in about half a second. And the judge can always
override the list by hand.

### 14. How will you protect user data?

**"Litigants can only see their own case, after entering the last 4 digits of their phone."**
Permissions (viewer, desk, registrar) are enforced inside the database, not just by hiding
buttons. All our demo data is simulated; a real launch would add consent, OTP and data-retention
rules under the DPDP Act 2023.

### 15. Can your solution be implemented in the real world?

**"Yes, it's already a live website, and courts already keep the data we need."** The next step is
a pilot with one District Legal Services Authority, importing past hearings from eCourts so the
hearing times are learned from real data. Spreadsheet (CSV) import is already built.

### 16. Who would use it?

**"The legal-aid desk (DLSA), the court registry, the judge, and the litigant."** The desk
registers cases, the registry manages the list, the judge can pin or move cases, and the litigant
checks their hearing in Odia on their phone.

### 17. Does the computer decide the cases?

**"No. It only plans the order of hearings. The judge always decides."** Every suggestion shows
its reason, and any change by the judge is logged.

### 18. Is your data real?

**"No, all cases are simulated, on purpose."** We had no access to real court records. We use a
fixed "seed", so anyone who runs our code gets exactly the same numbers.

### 19. How much would it cost?

**"Almost nothing to start."** It runs on free tiers of Vercel and Supabase today. A state-wide
rollout would need paid hosting (a small monthly cost) plus training for court staff.

### 20. Can it handle more courts?

**"Yes, each court is planned separately in milliseconds."** Adding a court means adding its
rooms and lawyers as data; the code doesn't change.

---

## 3. Questions for individual team members

### 21. What exactly did you contribute? / Which part did you develop?

Prepare **one sentence** each. Here's a template. Fill it in honestly; judges can tell when it's
made up.

| Member | "I worked on…" | "One thing I learned…" |
|---|---|---|
| Anurag Dandpat (leader) | ________________ | ________________ |
| Samriddhi Priya | ________________ | ________________ |
| Anurag Pradhan | ________________ | ________________ |
| Unnati Gupta | ________________ | ________________ |
| Prabin Choudhury | ________________ | ________________ |

*Good areas to claim if they're true for you:* research on the law (BNSS 479, legal aid), the
problem statistics, the pitch and slides, testing the website, the Odia text, the demo video.

### 22. Can you explain your code?

Pick **one** small piece you can explain. The easiest is the urgency score:
> "Each rule adds points. For example, days in jail divided by 12, up to 25 points, and SC/ST
> adds 6. The total is capped at 100, and 45 or more means HIGH."

### 23. What did you learn during the hackathon?

**Pick one real thing.** Examples: "how courts make cause lists", "what BNSS Section 479 says",
"how a website can work offline", "why tests matter", or "how to explain technical ideas
simply".

### 24. What challenges did you face?

**"Three big ones."**
1. **No real court data**, so we built a realistic simulation with a fixed seed so the results can
   be checked.
2. **Making the schedule clash-free**: a lawyer can't be in two rooms, or even two buildings,
   at once, so we added a 30-minute walking gap.
3. **Court Wi-Fi can fail**, so we made the whole website work offline.

### 25. Why should your team be selected over the other 29 teams?

**"Because DocketIQ isn't slides, it's a working, live, tested product."** Every number we show is
calculated and checked by 77 automatic tests, and we're honest about what's simulated. It solves
every part of the problem statement: triage, legal-aid matching, duration prediction, and
tracking whether aid was delivered.

---

## 4. Extra questions they might ask

### 26. What is BNSS Section 479?

**"A rule in India's new criminal procedure law (2023)."** An undertrial who has spent half the
maximum sentence in jail (one-third for a first-time offender) can be released on bond. DocketIQ
flags these people so they aren't forgotten.

### 27. What is a cause list?

**"The daily list of which cases each courtroom will hear, and when."**

### 28. Why Odia?

**"Because the litigants are in Odisha."** Many can't read English, so the hearing message and the
litigant page are in Odia, with an English option.

### 29. What will you build next?

**"Real SMS alerts, learning hearing times from real eCourts data, and a pilot with one legal-aid
authority."** Real SMS in India needs DLT registration, so today it's a preview.

### 30. What is your team's biggest strength?

**"We built something that works end to end, and we can explain every number."**

### 31. How does someone log in?

**"From the front page. There's a 'Who are you?' section with one card per user."** A judge gets
a one-click read-only login. The legal-aid desk and the registrar sign in with the email and
password the court gives them. A litigant just types their case number and the last 4 digits of
their phone. And the demo needs no login at all.

---

### Golden rules for answering
1. **Short first:** say the bold line, then stop. Let them ask more.
2. **Show, don't tell:** "Can I show you?" and open the website.
3. **Honest beats clever:** "We haven't tested that yet, but here's how we would" is a great
   answer.
4. **If a question gets too deep, explain *what it does*, not how the code is written:**
   "It finds the earliest time when both the courtroom and the lawyer are free." If you still
   don't know: "I don't know that detail off-hand, but the code is public and the automatic
   tests check it."
