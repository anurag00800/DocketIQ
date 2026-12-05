# DocketIQ: the tools we used

## 1. Programming languages and technologies

### Backend
| Tool | What it is |
|---|---|
| **TypeScript** | Our main programming language: **JavaScript with extra safety checks**. The scoring engine and the server code are written in it. |
| **Node.js** | Runs JavaScript/TypeScript **on the server**, not just in the browser. |
| **Next.js** | The framework that runs our server code, like the email-sending route (`/api/notify`). |
| **SQL (PostgreSQL)** | The database language. Our tables, security rules and database functions are written in SQL. |
| **Supabase** | The online service that hosts our PostgreSQL database and handles login. |
| **Python** | Used only for the **scoring study**: reading 460 court judgments and running the regression. |

### Frontend
| Tool | What it is |
|---|---|
| **HTML** | The structure of every page |
| **CSS (Tailwind CSS)** | The design: colours, layout, fitting phones and projectors |
| **TypeScript / JavaScript** | Makes the pages interactive (buttons, live score preview) |
| **React** | Builds the pages from reusable pieces (score ring, case card, buttons) |
| **Next.js** | Joins the pages together into one website |

## 2. Backend services, and what each one does on the website

| Tool | What it does on the website |
|---|---|
| **Supabase (database)** | Stores all the cases online, so the desk, registrar and judge see the **same cause list** |
| **Supabase Auth (login)** | **Sign in** as desk, registrar or judge; each person sees only the buttons they are allowed to use |
| **Row Level Security** | Stops anyone who isn't allowed from changing cases. A judge can **view** but not **edit** |
| **Supabase Realtime** | When the registrar changes the list, **everyone's screen updates instantly** |
| **Our scoring engine (TypeScript)** | Calculates the **urgency score with reasons** and builds the **clash-free timetable** |
| **Nodemailer + Gmail SMTP** | Sends the **real hearing-notice email**, in Odia and English |
| **Vercel** | Keeps the **website online** and updates it automatically when the code changes |
| **GitHub** | Saves **every version of the code**, so nothing is lost and judges can see it |
| **Vitest** | Checks automatically that the **score and timetable are always correct** (85 tests) |

## 3. What to say (pitch)

> "Our whole project is in **TypeScript**, which is JavaScript with type safety. The frontend uses **React and Next.js** with **Tailwind CSS**. The backend runs on **Node.js** through Next.js, with a **PostgreSQL** database on **Supabase** written in **SQL**. Supabase also gives us login, security rules and live updates. Real email notices go out through **Gmail SMTP**, **Vercel** hosts the site, **GitHub** stores the code, and **85 automatic tests** keep the scores correct. For the scoring study we used **Python**."

## 4. How it all connects (one line)

The user clicks in the **Next.js / React** frontend → our **TypeScript engine** scores and schedules the cases → **Supabase** (PostgreSQL) saves them and shares them live with everyone, with **Row Level Security** checking who may change what → **Vercel** hosts it all → emails go out through **Gmail SMTP**.
