# LEARN.md: Coding from zero, for DocketIQ

Hi Anurag. This file is for you. You don't need to know anything before reading it.
Read it slowly, one part at a time. Each phase will add a new part.

---

## Part 1: What is "code"?

**Code is a list of instructions for a computer.**

That's all it is. It's like a recipe.

A recipe says:
> 1. Take 2 eggs.
> 2. Break them into a bowl.
> 3. Stir.

Code says:
> 1. Take the number of days the person has been in jail.
> 2. Divide it by 12.
> 3. Add that to the urgency score.

The computer is like a very obedient cook who **cannot think**. It does **exactly** what the
recipe says, nothing more. If the recipe has a mistake, the cook makes the mistake.

We write code in special languages that both humans and computers can read. Ours is called
**TypeScript**. (More on that below.)

---

## Part 2: What is a website?

When you open a website, three things happen:

1. Your phone or laptop **asks** another computer somewhere: "Please send me the page."
2. That other computer **sends** the page.
3. Your **browser** (Chrome, Edge, Safari) **shows** it.

So a website is just **files kept on a computer that is always switched on**, ready to be sent
to anyone who asks.

👉 Our job: write those files, then put them on a computer that is always on.

---

## Part 3: Our tools, one by one

Think of building DocketIQ like **building a small office building**.

| Tool | What it is in simple words | In our building it is… |
|------|---------------------------|------------------------|
| **Node.js** | A program that lets your laptop run our code. | The **electricity**. Nothing works without it. |
| **npm** | A shop that gives free ready-made code pieces. | The **hardware shop** where we buy doors and windows instead of making them. |
| **Git** | Saves a photo of all our code every time we finish something. | A **camera**. If we break something, we look at an old photo and go back. |
| **GitHub** | A website that keeps those photos safe online. | A **locker** outside the building. |
| **Next.js** | A ready skeleton for websites. | The **walls and floors**. |
| **React** | Lets us build the screen from small reusable blocks. | **LEGO bricks**. One brick = one button or one card. |
| **TypeScript** | The language we write in. It checks our mistakes. | A **strict teacher** who says "this should be a number, not a word!" before anyone gets hurt. |
| **Tailwind** | A quick way to choose colours, sizes and spacing. | **Paint and furniture**. |
| **shadcn/ui** | Ready-made nice buttons, boxes and pop-ups. | **Ready-made furniture** from a good shop. |
| **Vitest** | Runs automatic checks on our code. | A **safety inspector** who checks every room before opening day. |
| **Vercel** | A computer that is always on and shows our website to the world. | The **land** where the building stands, with a public address. |
| **Supabase** | An online cupboard to store data (maybe later). | A **shared filing cabinet** that many offices can open. |
| **localStorage** | A small storage box inside each browser. | A **drawer in your own desk**. Works even with no internet. |

---

## Part 4: How the pieces of DocketIQ talk to each other

Imagine a **court office** with three people.

```
   👤 You (the user) click a button on the website
                 │
                 ▼
   🪟 THE SCREEN (front desk)
      Shows forms, buttons, the cause list.
      It does NOT decide anything. It only shows.
                 │  "Here is a new bail case. What should we do?"
                 ▼
   🧠 THE ENGINE (the brain / the clerk who thinks)
      Gives the urgency score (0 to 100).
      Finds a free courtroom, a free time and a matching lawyer.
                 │  "Please save this."
                 ▼
   🗄️ THE DATA LAYER (the filing cabinet)
      Today: a drawer in the browser (localStorage).
      Later: an online cabinet (Supabase).
```

Why split it like this?
- **The brain can be tested alone.** The safety inspector (Vitest) checks the brain without
  needing any screen.
- **The screen never makes up numbers.** It only shows what the brain calculated. So when a
  judge asks "is this number real?", the answer is always yes.
- **We can change the filing cabinet later** without touching the brain or the screen.

> 🎤 **How to say it to a judge:**
> "DocketIQ has three layers: the screen, a tested scheduling engine, and a data layer. The
> engine makes every decision, so every number on screen is really calculated."

---

## Part 5: Where our files are

A folder is like a cupboard. Here is what's inside ours:

```
docketiq-prototype/            ← the whole project
├─ index.html                  ← our OLD demo. We never touch it. It's the backup.
├─ CLAUDE.md                   ← notes about the project (the briefing)
├─ docs/
│  └─ LEARN.md                 ← this file you are reading
└─ web/                        ← the NEW website lives here
   ├─ src/app/                 ← the pages (each folder = one web page)
   ├─ src/components/          ← the LEGO bricks (buttons, cards…)
   ├─ src/lib/                 ← the brain (engine) and filing cabinet (data layer)
   └─ package.json             ← the shopping list of tools we bought from npm
```

---

## Part 6: Three magic words (commands)

A **command** is a sentence you type to tell the computer to do something.
You type it in the **terminal** (a black or blue window where you type instead of click).
You must be inside the `web` folder.

| You type | What happens |
|----------|--------------|
| `npm run dev` | Switches the website ON, only on your laptop. Open **http://localhost:3000** to see it. (`localhost` means "this same laptop".) |
| `npm test` | The safety inspector checks everything. Green = good. Red = something is wrong. |
| `npm run build` | Makes the final, fast version. If this works on your laptop, it will work on Vercel too. |

---

## Part 7: Tiny dictionary

- **Browser**: the app you use to open websites (Chrome, Edge).
- **Bug**: a mistake in the code.
- **Commit**: one saved photo of the code (Git).
- **Branch**: a separate copy to try new things without breaking the main copy.
- **Main**: the main copy, the one that goes live.
- **Deploy**: put the website on the internet.
- **Function**: one small recipe inside the code, with a name, like `triage` (give a score).
- **Test**: a small check, like "a lawyer is never in two courtrooms at the same time".

---

✅ **That's all for now.** You don't need to remember everything. When we build the brain
(Phase 1), I'll add a part that explains it the same simple way, with real examples from our
cases.
