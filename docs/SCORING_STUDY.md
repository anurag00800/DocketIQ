# DocketIQ scoring study: what real judgments taught us

We read **460 real judgments** from Indian Kanoon (mostly the Orissa High Court), at least 50 in each of 8 legal-aid domains. We used them to build and test the new **Gravity + Harm** part of the urgency score (`web/src/lib/engine/gravity.ts`). Every case below links to the full judgment, so anyone can check it.

> **How we read them (honest note):** a script downloaded each judgment and found the facts with simple text patterns: sections charged, the sentence, the victim's age, whether the accused was a relative or teacher, a death, amounts and the outcome. Patterns can miss or misread a fact, so treat the 'facts found' column as a first reading. Click the link to see the real judgment. Nothing here is a real litigant of DocketIQ: the app's cases are still simulated.

## 1. The problem the senior found

The old score gave every case in the same domain the same points. A POCSO rape of a 9-year-old and a child-labour case both got just "+5 child". We needed a fair way to tell them apart that a court would accept.

## 2. The new algorithm (added on top of the old checklist)

| Part | Where it comes from | Points |
|---|---|---|
| **Gravity** | The **punishment the law sets** for the offence charged: max death/life 17 · over 7 years 12 · over 3 years 8 · up to 3 years 4 · +3 if the law sets a minimum of 10+ years | 4 to 20 |
| **Harm** | Facts that judges treat as aggravating in the judgments below (victim under 12, accused in a position of trust, death, burns, destitute dependant, wages unpaid for months, tribal land…) | up to 12 |
| Custody, BNSS 479, juvenile, DV, SC/ST, BPL, woman/child/senior/disability, pending months, base | The old rules (unchanged) | as before |

**Never scored:** who the victim is (rank, wealth, VIP). Article 14 of the Constitution: equality before the law. Each Harm fact needs a proof number; without one it is shown as *unverified*.

**Why the law's punishment?** Parliament has already ranked offences by seriousness. Using its ranking means DocketIQ does not invent its own morality, and every point can be traced to a section of an Act.

## 3. Does the law's ranking match what courts actually do?

Median sentence the trial court gave, for each offence (only judgments where a sentence was found):

| Offence | Law's punishment | Gravity points | Judgments with a sentence | Median sentence given |
|---|---|---|---|---|
| Murder (IPC 302) | life to death | 20 | 13 | life or more |
| Rape (IPC 376) | 10 yrs to life | 20 | 10 | 8.5 years |
| POCSO 6 | 20 yrs to death | 20 | 8 | 10 years |
| Attempt to murder (IPC 307) | up to life | 17 | 4 | 5 years |
| Dowry death (IPC 304B) | 7 yrs to life | 17 | 2 | 8.5 years |
| POCSO 8 | 3 yrs to 5 yrs | 8 | 4 | 4 years |
| Death by negligence (IPC 304A) | up to 5 yrs | 8 | 7 | 1 years |
| Cheque bounce (NI 138) | up to 2 yrs | 4 | 8 | 1 years |

**Test:** across 53 criminal judgments with a sentence, the new points (Gravity + Harm) and the sentence the court gave rise together: rank correlation **ρ = 0.59** (child-protection cases alone: ρ = 0.55, 27 cases). With the old score, every case in a domain had the same points, so there was **nothing** to compare. ρ = 1 would mean a perfect match and 0 no link at all. Our score is about **urgency**, not punishment, so we don't expect 1. But a score that ignores how serious the court found the case would be hard to defend.

## 3a. The algorithm, step by step

For every case the legal-aid desk registers:

1. **Old checklist (unchanged):** custody days ÷ 12 (max 25) · BNSS 479 release check (25 / 18 / 8) · criminal case with the accused in custody +8 · juvenile +10 · domestic violence +8 · SC/ST +6 · BPL +6 · woman/child/senior/disability +5 · pending months ÷ 6 (max 12) · base +6.
2. **Gravity (NEW):** the desk picks the offence charged. DocketIQ looks up the punishment in the Act:
   `Gravity = 17 if the maximum is death or life, 12 if over 7 years, 8 if over 3 years, else 4; plus 3 if the minimum is 10 years or more (max 20)`.
3. **Harm (NEW):** the desk ticks the facts that apply and types a proof number for each. Each fact adds its points, up to 12 in total. A fact without proof still counts but shows as *unverified*.
4. **Total** = checklist + Gravity + Harm, capped at 100. High at 45 or more, Medium at 25 or more.
5. **Order of the day:** pinned cases first, then highest score, then oldest filing. Then the scheduler finds a room and a skill-matched advocate.

Every point is written as a reason on the screen, so a judge can add them up by hand.

## 3b. What the computer learned from the judgments (the ML behind it)

**Method: linear regression**, the simplest and most explainable kind of machine learning. It finds how much each fact moves an outcome when all the other facts are held equal. We repeated each fit 500 times on random resamples of the cases (a *bootstrap*) to see how sure the result is, and we report the middle 80% range.

**Model 1 (criminal cases): what drives the sentence?**

`log(1 + sentence in years) = a × Gravity + b1 × victim under 12 + b2 × accused in position of trust + b3 × threat to life + b4 × dowry demand + c`

A fact's learned points = b ÷ a, in other words *how many Gravity points this fact is worth in real sentences*.

Trained on **52 criminal judgments** where the sentence was found. Result: each Gravity point goes with about **11% longer sentences**. It was positive in 100% of 1,000 resamples (80% range 9% to 13% per point). So the law's punishment, the core of the new score, is clearly what drives real sentences.

| Fact | Judgments with it | Learned points | Middle 80% range | Decision |
|---|---|---|---|---|
| victim under 12 | 9 | 0.8 | -2.2 to 4.4 | not enough evidence yet: keep the legal default |
| accused in position of trust | 14 | 0.8 | -1.0 to 3.5 | not enough evidence yet: keep the legal default |
| burns / suicide / threat to life | 5 | -5.9 | -12.7 to 0.8 | not enough evidence yet: keep the legal default |
| dowry demand | 7 | 3.5 | -3.0 to 10.3 | not enough evidence yet: keep the legal default |

**Model 2 (motor accidents, 26 judgments with an award): what drives compensation?**

`log(award) = b1 × death + b2 × permanent disability + c`

| Fact | Judgments with it | Award compared with other accident cases | Middle 80% range | Decision |
|---|---|---|---|---|
| victim died | 18 | 17.8× | 8.9× to 33.9× | **raised to the per-fact maximum, 8 points** |
| permanent disability | 7 | 0.8× | 0.4× to 1.8× | not enough evidence yet: keep the legal default |

**Model 3 (maintenance, 29 judgments with a monthly amount):** with a minor child dependant, the award was 1.14× (80% range 0.56× to 2.27×). Not clear yet: keep the legal default.

**What we changed in the code because of this:** *the accident victim died* went from 6 to **8 points**. That is the clearest effect in the study, and 8 is our maximum for a single fact. The law-based Gravity rule is confirmed. The other facts keep their legal defaults until a larger, lawyer-checked set of cases gives a clear answer.

**Why we did not let a model set every point:**

- About 460 judgments, read by a script, is too few and too noisy for that.
- A court must be able to explain every priority.
- A model trained on past judgments copies past bias.
- Bail outcomes could not be learned: 39 of 43 bail orders found were grants, so there were too few refusals to compare.

**Next step:** with the DLSA's own records (thousands of cases, checked by lawyers), re-run the same models every quarter and publish the new point values. A committee approves them, and every change is logged.

## 4. What each domain taught us (which facts courts weigh)

**Child protection (POCSO, child labour, juvenile justice)** (56 judgments). Main charges: POCSO 6 ×20, Rape (IPC 376) ×14, POCSO 4 ×6, POCSO 8 ×5, Murder (IPC 302) ×4. Aggravating facts found: accused in position of trust ×20, victim under 12 ×8.

**Bail and undertrial custody** (57 judgments). Main charges: Cheating (IPC 420) ×17, Murder (IPC 302) ×14, NDPS commercial qty ×6, NDPS small qty ×4, Attempt to murder (IPC 307) ×3. Aggravating facts found: victim under 12 ×3.

**Domestic violence and dowry** (58 judgments). Main charges: Cruelty (IPC 498A) ×12, Dowry death (IPC 304B) ×7, Murder (IPC 302) ×5, Cheque bounce (NI 138) ×1, Rape (IPC 376) ×1. Aggravating facts found: dowry demand ×44, burns / suicide / threat to life ×17, minor child dependant ×4, accused in position of trust ×2, victim under 12 ×1.

**Maintenance (wife, children, parents)** (60 judgments). Main charges: Cruelty (IPC 498A) ×3. Aggravating facts found: minor child dependant ×31.

**Motor accidents** (56 judgments). Main charges: Death by negligence (IPC 304A) ×22, Murder (IPC 302) ×3, Attempt to murder (IPC 307) ×1, Kidnapping (IPC 363) ×1. Aggravating facts found: victim died ×38, permanent disability ×7.

**Labour and wages** (57 judgments). Main charges: civil, no offence. Aggravating facts found: permanent disability ×2.

**Cheque bounce (NI Act 138)** (58 judgments). Main charges: Cheque bounce (NI 138) ×47, Rape (IPC 376) ×2, NDPS commercial qty ×1, Murder (IPC 302) ×1, Cruelty (IPC 498A) ×1. Aggravating facts found: none detected automatically.

**Land and property** (58 judgments). Main charges: Theft (IPC 379) ×1, Murder (IPC 302) ×1, Cheating (IPC 420) ×1. Aggravating facts found: tribal land ×23.

## 5. Same domain, different scores: two real examples

- [Shatrughna Baban Meshram vs The State Of Maharashtra](https://indiankanoon.org/doc/17904216/) (2 November, 2020): main charge **Murder (IPC 302)**, facts: victim under 12, accused in position of trust → Gravity 20 + Harm 10 = **30 points**.
- [Rabin Burman vs State Of Sikkim](https://indiankanoon.org/doc/134507765/) (28 August, 2017): main charge **POCSO 8**, facts: none found → Gravity 8 + Harm 0 = **8 points**.

Under the old score, both got the same points.

## 6. Every judgment we read

Columns: main charge (the gravest offence the judgment discusses) · facts found automatically · sentence the trial court gave (if found) · the High Court's outcome · DocketIQ points from Gravity + Harm.

### Child protection (POCSO, child labour, juvenile justice) (56 judgments)

| # | Case | Court · date | Main charge | Facts found | Sentence | Outcome | Points |
|---|---|---|---|---|---|---|---|
| 1 | [Shatrughna Baban Meshram vs The State Of Maharashtra](https://indiankanoon.org/doc/17904216/) | Supreme Court · 2 November, 2020 | Murder (IPC 302) | victim under 12, accused in position of trust | 10 yrs | see judgment | 20+10 = **30** |
| 2 | [State Of Punjab vs Sonu Singh](https://indiankanoon.org/doc/19024842/) | Punjab-Haryana HC · 19 March, 2026 | Murder (IPC 302) | victim under 12, accused in position of trust | life | disposed of | 20+10 = **30** |
| 3 | [Abul Kasem vs The State Of Nagaland And Anr](https://indiankanoon.org/doc/85572219/) | Gauhati HC - Kohima · 20 May, 2026 | POCSO 6 | victim under 12, accused in position of trust | 3 yrs | appeal dismissed (conviction upheld) | 20+10 = **30** |
| 4 | [- vs -](https://indiankanoon.org/doc/6916468/) | Orissa HC · 20 June, 2024 | POCSO 6 | victim under 12 | – | appeal allowed (relief to accused) | 20+6 = **26** |
| 5 | [State Of Haryana vs Pawan Alias Moni](https://indiankanoon.org/doc/29815661/) | Punjab-Haryana HC · 11 August, 2026 | Murder (IPC 302) | victim under 12 | life | disposed of | 20+6 = **26** |
| 6 | [State Of U.P. vs Sonu Kushwaha](https://indiankanoon.org/doc/47954856/) | Supreme Court · 5 July, 2023 | POCSO 6 | victim under 12 | 10 yrs | appeal allowed (relief to accused) | 20+6 = **26** |
| 7 | [Ningappa Alias Kuddaningappa S/O ... vs The State Of Karnataka](https://indiankanoon.org/doc/127010330/) | Karnataka HC · 11 November, 2024 | Rape (IPC 376) | victim under 12 | 7 yrs | appeal allowed (relief to accused) | 20+6 = **26** |
| 8 | [Criminal Procedure Code vs State Of Odisha](https://indiankanoon.org/doc/107953711/) | Orissa HC · 15 May, 2026 | Rape (IPC 376) | accused in position of trust, victim 16 yrs | 20 yrs | appeal allowed (relief to accused) | 20+4 = **24** |
| 9 | [Criminal Procedure vs State Of Odisha](https://indiankanoon.org/doc/187448829/) | Orissa HC · 15 May, 2026 | POCSO 6 | accused in position of trust, victim 15 yrs, custody 9 yrs | 14 yrs | appeal dismissed (conviction upheld) | 20+4 = **24** |
| 10 | [Tikiri Behera vs State Of Odisha](https://indiankanoon.org/doc/73205980/) | Orissa HC · 2 August, 2023 | POCSO 6 | accused in position of trust | 10 yrs | appeal dismissed (conviction upheld) | 20+4 = **24** |
| 11 | [Tufan Marwadi @ Chundi vs State Of Odisha](https://indiankanoon.org/doc/119446052/) | Orissa HC · 9 August, 2023 | Rape (IPC 376) | accused in position of trust | – | appeal dismissed (conviction upheld) | 20+4 = **24** |
| 12 | [- vs -](https://indiankanoon.org/doc/129499392/) | Orissa HC · 6 May, 2024 | POCSO 6 | accused in position of trust | – | appeal allowed (relief to accused) | 20+4 = **24** |
| 13 | [Litu Behera Alias Jaga vs State Of Orissa](https://indiankanoon.org/doc/98093630/) | Orissa HC · 6 January, 2018 | POCSO 4 | accused in position of trust, victim 16 yrs | 10 yrs | appeal allowed (relief to accused) | 20+4 = **24** |
| 14 | [Sanjib Mazumdar @ Bul vs The State Of Assam And Anr](https://indiankanoon.org/doc/48520301/) | Gauhati HC · 26 May, 2026 | POCSO 6 | accused in position of trust, victim 12 yrs | 20 yrs | appeal allowed (relief to accused) | 20+4 = **24** |
| 15 | [Ashok @ Bhaiyya S/O. Magan Koli vs The State Of Maharashtra](https://indiankanoon.org/doc/47482545/) | Bombay HC · 27 July, 2021 | POCSO 6 | accused in position of trust | – | appeal dismissed (conviction upheld) | 20+4 = **24** |
| 16 | [J.Ajit Babu vs State Rep. By](https://indiankanoon.org/doc/23186421/) | Madras HC · 22 October, 2024 | POCSO 6 | accused in position of trust | 10 yrs | appeal allowed (relief to accused) | 20+4 = **24** |
| 17 | [J.Ajit Babu vs State Rep. By](https://indiankanoon.org/doc/31449226/) | Madras HC · 22 October, 2024 | POCSO 6 | accused in position of trust | 10 yrs | appeal allowed (relief to accused) | 20+4 = **24** |
| 18 | [Nagarik Suraksha Sanhita vs State Of Odisha & Anr](https://indiankanoon.org/doc/97709843/) | Orissa HC · 31 July, 2026 | Rape (IPC 376) | victim 16 yrs | 10 yrs | appeal allowed (relief to accused) | 20+0 = **20** |
| 19 | [Bharatiyanagarik Suraksha Sanhita vs State Of Odisha](https://indiankanoon.org/doc/158821529/) | Orissa HC · 31 July, 2026 | Rape (IPC 376) | – | – | appeal dismissed (conviction upheld) | 20+0 = **20** |
| 20 | [Bharatiyanagarik Suraksha Sanhita vs State Of Odisha](https://indiankanoon.org/doc/43175679/) | Orissa HC · 31 July, 2026 | Rape (IPC 376) | – | – | appeal dismissed (conviction upheld) | 20+0 = **20** |
| 21 | [Anil Kumar Dash @ vs State Of Odisha](https://indiankanoon.org/doc/179178937/) | Orissa HC · 31 July, 2023 | POCSO 6 | – | – | disposed of | 20+0 = **20** |
| 22 | [Dabu @ Santosh Kumar vs State Of Odisha](https://indiankanoon.org/doc/22251892/) | Orissa HC · 28 March, 2024 | POCSO 6 | – | – | see judgment | 20+0 = **20** |
| 23 | [Dabu @ Santosh Kumar vs State Of Odisha](https://indiankanoon.org/doc/153300083/) | Orissa HC · 28 March, 2024 | POCSO 6 | – | – | see judgment | 20+0 = **20** |
| 24 | [Bablu Verma vs State Of Odisha](https://indiankanoon.org/doc/155242695/) | Orissa HC · 22 May, 2026 | POCSO 6 | victim 12 yrs | 7 yrs | appeal dismissed (conviction upheld) | 20+0 = **20** |
| 25 | [Pramod Gouda vs State Of Odisha & Ors](https://indiankanoon.org/doc/111852300/) | Orissa HC · 28 July, 2026 | Murder (IPC 302) | custody 28 yrs | life | disposed of | 20+0 = **20** |
| 26 | [Sushanta Naik vs State Of Odisha](https://indiankanoon.org/doc/41895797/) | Orissa HC · 31 July, 2023 | POCSO 6 | – | – | bail granted | 20+0 = **20** |
| 27 | [Prasanta Kumar Swain vs State Of Odisha & Anr](https://indiankanoon.org/doc/152613126/) | Orissa HC · 2 July, 2026 | POCSO 6 | – | – | disposed of | 20+0 = **20** |
| 28 | [Sagar Kachhap vs State Of Odisha](https://indiankanoon.org/doc/115419307/) | Orissa HC · 16 July, 2025 | POCSO 6 | – | – | disposed of | 20+0 = **20** |
| 29 | [Ranjan Tarai And Another vs State Of Odisha](https://indiankanoon.org/doc/117198047/) | Orissa HC · 22 July, 2025 | POCSO 6 | – | – | bail granted | 20+0 = **20** |
| 30 | [Sushanta Kumar Naik vs State Of Odisha](https://indiankanoon.org/doc/25496387/) | Orissa HC · 2 August, 2024 | Rape (IPC 376) | custody 5 yrs | 10 yrs | bail granted | 20+0 = **20** |
| 31 | [Sarala Biswal vs State Of Odisha](https://indiankanoon.org/doc/94779288/) | Orissa HC · 24 July, 2023 | Rape (IPC 376) | custody 7 yrs | – | bail granted | 20+0 = **20** |
| 32 | [Taleswar Mallick vs State Of Odisha & Anr](https://indiankanoon.org/doc/66069240/) | Orissa HC · 12 May, 2026 | Rape (IPC 376) | – | – | disposed of | 20+0 = **20** |
| 33 | [Suresh Mallik vs State Of Odisha](https://indiankanoon.org/doc/118885794/) | Orissa HC · 7 July, 2025 | POCSO 4 | – | – | disposed of | 20+0 = **20** |
| 34 | [Chaitan Birua @ Chaga @ vs State Of Odisha](https://indiankanoon.org/doc/77694057/) | Orissa HC · 24 July, 2023 | POCSO 4 | – | – | bail granted | 20+0 = **20** |
| 35 | [Dilli Khuntia vs State Of Odisha](https://indiankanoon.org/doc/168290127/) | Orissa HC · 8 April, 2021 | POCSO 6 | – | – | bail granted | 20+0 = **20** |
| 36 | [Vishal Som vs State Of Odisha](https://indiankanoon.org/doc/66482731/) | Orissa HC · 25 June, 2026 | Rape (IPC 376) | victim 16 yrs, custody 5 yrs | 10 yrs | appeal dismissed (conviction upheld) | 20+0 = **20** |
| 37 | [Janapriya Si vs State Of Odisha](https://indiankanoon.org/doc/111651351/) | Orissa HC · 15 May, 2026 | Rape (IPC 376) | – | – | see judgment | 20+0 = **20** |
| 38 | [Janapriya Si vs State Of Odisha](https://indiankanoon.org/doc/111128599/) | Orissa HC · 15 May, 2026 | Rape (IPC 376) | – | – | see judgment | 20+0 = **20** |
| 39 | [Mahesh S/O. Balappa Shivannagol vs The State Of Karnataka](https://indiankanoon.org/doc/106365059/) | Karnataka HC · 27 September, 2024 | POCSO 4 | – | – | appeal allowed (relief to accused) | 20+0 = **20** |
| 40 | [Sanju Alias Babu Siddappa Daddi vs The State Of Karnataka](https://indiankanoon.org/doc/35782102/) | Karnataka HC · 27 September, 2024 | POCSO 4 | – | – | appeal allowed (relief to accused) | 20+0 = **20** |
| 41 | [Sri. Somashekhar Duradundeshwar ... vs State Of Karnataka](https://indiankanoon.org/doc/85442179/) | Karnataka HC · 27 September, 2024 | POCSO 4 | – | – | appeal allowed (relief to accused) | 20+0 = **20** |
| 42 | [Chewang Sherpa vs State Of Sikkim](https://indiankanoon.org/doc/71168237/) | Sikkim HC · 10 July, 2026 | Rape (IPC 376) | victim 16 yrs | 5 yrs | appeal allowed (relief to accused) | 20+0 = **20** |
| 43 | [Somaraju Srikanth, vs The State Of Telangana,](https://indiankanoon.org/doc/21625883/) | Telangana HC · 27 November, 2024 | Rape (IPC 376) | – | life | appeal allowed (relief to accused) | 20+0 = **20** |
| 44 | [Milap vs State Of Chhattisgarh](https://indiankanoon.org/doc/119382452/) | Chattisgarh HC · 14 July, 2023 | POCSO 6 | victim 12 yrs | – | appeal allowed (relief to accused) | 20+0 = **20** |
| 45 | [Rakesh Gurung @ Chandan @ Prakash vs State Of Sikkim](https://indiankanoon.org/doc/143935094/) | Sikkim HC · 18 May, 2016 | POCSO 10 | victim under 12 | 4 yrs | appeal dismissed (conviction upheld) | 8+6 = **14** |
| 46 | [Nagarik Suraksha Sanhita vs State Of Odisha](https://indiankanoon.org/doc/88698770/) | Orissa HC · 31 July, 2026 | Kidnapping (IPC 363) | accused in position of trust, victim 14 yrs | 3 yrs | appeal dismissed (conviction upheld) | 8+4 = **12** |
| 47 | [Prasanta Kamela vs State Of Odisha](https://indiankanoon.org/doc/170012840/) | Orissa HC · 22 May, 2026 | POCSO 8 | accused in position of trust, victim 12 yrs | 5 yrs | appeal dismissed (conviction upheld) | 8+4 = **12** |
| 48 | [Chander Singh vs State](https://indiankanoon.org/doc/59885696/) | Delhi HC · 3 June, 2016 | POCSO 8 | accused in position of trust, victim 12 yrs | – | disposed of | 8+4 = **12** |
| 49 | [Rohit Pal vs The State Of West Bengal](https://indiankanoon.org/doc/147650721/) | Calcutta HC (Appellete Side) · 31 March, 2022 | POCSO 8 | accused in position of trust | 3 yrs | appeal allowed (relief to accused) | 8+4 = **12** |
| 50 | [Vinay Malik vs State Of Chhattisgarh](https://indiankanoon.org/doc/5066113/) | Chattisgarh HC · 15 July, 2026 | Kidnapping (IPC 363) | accused in position of trust | – | see judgment | 8+4 = **12** |
| 51 | [Rishabh Berisal vs State Of Chhattisgarh](https://indiankanoon.org/doc/125122135/) | Chattisgarh HC · 15 July, 2026 | Kidnapping (IPC 363) | accused in position of trust | – | see judgment | 8+4 = **12** |
| 52 | [Balaji vs State: Represented By](https://indiankanoon.org/doc/71097511/) | Madras HC · 24 November, 2022 | POCSO 8 | accused in position of trust, victim 17 yrs | 5 yrs | appeal dismissed (conviction upheld) | 8+4 = **12** |
| 53 | [Umakanta Rout vs State Of Odisha](https://indiankanoon.org/doc/68323899/) | Orissa HC · 3 July, 2025 | POCSO 10 | – | – | bail refused | 8+0 = **8** |
| 54 | [Nagarik Suraksha Sanhita vs State Of Odisha](https://indiankanoon.org/doc/180076447/) | Orissa HC · 31 July, 2026 | Outraging modesty (IPC 354) | – | 2 yrs | appeal allowed (relief to accused) | 8+0 = **8** |
| 55 | [Rabin Burman vs State Of Sikkim](https://indiankanoon.org/doc/134507765/) | Sikkim HC · 28 August, 2017 | POCSO 8 | – | 3 yrs | see judgment | 8+0 = **8** |
| 56 | [Nirakar Panigrahi vs State Of Odisha](https://indiankanoon.org/doc/89421820/) | Orissa HC · 14 July, 2025 | civil | – | – | disposed of | 0+0 = **0** |

### Bail and undertrial custody (57 judgments)

| # | Case | Court · date | Main charge | Facts found | Sentence | Outcome | Points |
|---|---|---|---|---|---|---|---|
| 1 | [Vishal Yadav vs State Govt. Of Up](https://indiankanoon.org/doc/154440315/) | Delhi HC · 6 February, 2015 | Murder (IPC 302) | victim under 12, custody 12 yrs, Rs 1,000/month | 10 yrs | see judgment | 20+6 = **26** |
| 2 | [S.Vijayashankar vs The State Of Tamil Nadu](https://indiankanoon.org/doc/128551506/) | Madras HC · 4 September, 2019 | Murder (IPC 302) | victim under 12, Rs 6,000/month | death | petition allowed | 20+6 = **26** |
| 3 | [Vikas Yadav vs State Of U.P And Ors. Etc. Etc](https://indiankanoon.org/doc/129750439/) | Supreme Court · 3 October, 2016 | Murder (IPC 302) | – | 10 yrs | disposed of | 20+0 = **20** |
| 4 | [The Home Secretary (Prison) vs H. Nilofer Nisha](https://indiankanoon.org/doc/7964850/) | Supreme Court · 23 January, 2020 | Murder (IPC 302) | – | life | appeal allowed (relief to accused) | 20+0 = **20** |
| 5 | [Asha Ranjan vs State Of Bihar And Ors](https://indiankanoon.org/doc/122252422/) | Supreme Court · 15 February, 2017 | Murder (IPC 302) | – | 10 yrs | disposed of | 20+0 = **20** |
| 6 | [State Of Bihar vs Ramdaras Ahir And Ors.](https://indiankanoon.org/doc/1126547/) | Patna HC · 6 August, 1984 | Murder (IPC 302) | custody 16 yrs | – | see judgment | 20+0 = **20** |
| 7 | [Sanjeev Nanda vs The State](https://indiankanoon.org/doc/79222242/) | Delhi HC · 12 May, 2009 | Murder (IPC 302) | custody 1.67 yrs | – | disposed of | 20+0 = **20** |
| 8 | [Gokul Singh Rammilan Singh Patel vs State Of M.P.](https://indiankanoon.org/doc/1292441/) | Madhya Pradesh HC · 14 September, 1998 | Murder (IPC 302) | – | – | bail granted | 20+0 = **20** |
| 9 | [Pradeep Singh vs State Of M.P.](https://indiankanoon.org/doc/48254628/) | Madhya Pradesh HC · 22 August, 2022 | Murder (IPC 302) | custody 14 yrs | – | appeal allowed (relief to accused) | 20+0 = **20** |
| 10 | [Anil Gaur @ Sonu @ Sonu Tomar vs State Of U.P.](https://indiankanoon.org/doc/6190694/) | Allahabad HC · 12 September, 2022 | Murder (IPC 302) | – | – | see judgment | 20+0 = **20** |
| 11 | [Meenu Dewan vs State](https://indiankanoon.org/doc/56264377/) | Delhi HC · 13 January, 2009 | Murder (IPC 302) | custody 2 yrs | – | bail refused | 20+0 = **20** |
| 12 | [Prempal & Ors. vs The Commissioner Of Police & Ors.](https://indiankanoon.org/doc/121309564/) | Delhi HC · 25 March, 2010 | Rape (IPC 376) | custody 2 yrs | 1 yrs | disposed of | 20+0 = **20** |
| 13 | [Re-Inhuman Conditions In 1382 Prisons ... vs State Of Assam](https://indiankanoon.org/doc/88050370/) | Supreme Court · 15 September, 2017 | Murder (IPC 302) | – | – | see judgment | 20+0 = **20** |
| 14 | [Association Of Victims Of Uphaar ... vs Union Of India And Ors.](https://indiankanoon.org/doc/889432/) | Delhi HC · 29 February, 2000 | Murder (IPC 302) | – | – | see judgment | 20+0 = **20** |
| 15 | [Deepak @ Tutan @ Bharat Sharma vs State Of Nct Of Delhi](https://indiankanoon.org/doc/99829746/) | Delhi HC · 18 September, 2024 | Murder (IPC 302) | custody 6 yrs | – | bail refused | 20+0 = **20** |
| 16 | [Jaggu vs State Of Himachal Pradesh Il](https://indiankanoon.org/doc/21622267/) | Himachal Pradesh HC · 4 March, 2024 | Attempt to murder (IPC 307) | – | 5 yrs | see judgment | 17+0 = **17** |
| 17 | [Jaggu vs State Of Himachal Pradesh Il](https://indiankanoon.org/doc/53981882/) | Himachal Pradesh HC · 15 March, 2024 | Attempt to murder (IPC 307) | – | 5 yrs | see judgment | 17+0 = **17** |
| 18 | [Mohd. Waqar Lone vs National Investigation Agency & Anr](https://indiankanoon.org/doc/172308944/) | Delhi HC · 25 November, 2026 | Attempt to murder (IPC 307) | – | – | appeal allowed (relief to accused) | 17+0 = **17** |
| 19 | [Shital Biswas vs Narcotics Control Bureau](https://indiankanoon.org/doc/30142591/) | Calcutta HC (Appellete Side) · 20 December, 2021 | NDPS commercial qty | custody 5 yrs | – | bail granted | 15+0 = **15** |
| 20 | [Union Of India vs Chidiebere Kingsley Nawchara](https://indiankanoon.org/doc/9029756/) | Supreme Court · 17 August, 2026 | NDPS commercial qty | custody 2 yrs | – | see judgment | 15+0 = **15** |
| 21 | [Sr. No vs Ut Of J&K](https://indiankanoon.org/doc/117497953/) | Jammu & Kashmir HC · 7 October, 2025 | NDPS commercial qty | – | – | bail granted | 15+0 = **15** |
| 22 | [Smti Junali Narzary vs The State Of Ap](https://indiankanoon.org/doc/138435831/) | Gauhati HC - Itanagar · 28 August, 2026 | NDPS commercial qty | custody 0.83 yrs | – | bail granted | 15+0 = **15** |
| 23 | [Sadiq Khan vs State Of Rajasthan](https://indiankanoon.org/doc/83299005/) | Rajasthan HC - Jodhpur · 7 October, 2026 | NDPS commercial qty | custody 7 yrs | – | bail granted | 15+0 = **15** |
| 24 | [Page No.# 1/9 vs The State Of Assam](https://indiankanoon.org/doc/58695558/) | Gauhati HC · 8 January, 2025 | NDPS commercial qty | – | – | bail granted | 15+0 = **15** |
| 25 | [Prashant Sakharam Atre vs State Of Maharashtra And Anr](https://indiankanoon.org/doc/90387710/) | Bombay HC · 20 March, 2025 | POCSO 8 | victim under 12 | – | bail granted | 8+6 = **14** |
| 26 | [Leena Paulose vs Directorate Of Enforcement](https://indiankanoon.org/doc/163970760/) | Delhi HC · 5 May, 2026 | Cheating (IPC 420) | custody 3 yrs | – | bail granted | 8+0 = **8** |
| 27 | [Basudev Behera vs State Of Odisha ....... Opposite Party](https://indiankanoon.org/doc/123221017/) | Orissa HC · 13 February, 2025 | Cheating (IPC 420) | custody 7 yrs | – | bail granted | 8+0 = **8** |
| 28 | [Basudev Behera vs State Of Odisha ....... Opposite Party](https://indiankanoon.org/doc/88139124/) | Orissa HC · 13 February, 2025 | Cheating (IPC 420) | custody 7 yrs | – | bail granted | 8+0 = **8** |
| 29 | [Christian James Michel vs Directorate Of Enforcement](https://indiankanoon.org/doc/5380057/) | Delhi HC · 4 March, 2025 | Cheating (IPC 420) | custody 1.25 yrs | – | petition allowed | 8+0 = **8** |
| 30 | [Basudev Behera vs State Of Odisha ....... Opposite Party](https://indiankanoon.org/doc/112827726/) | Orissa HC · 13 February, 2025 | Cheating (IPC 420) | custody 7 yrs | – | bail granted | 8+0 = **8** |
| 31 | [Basudev Behera vs State Of Odisha ....... Opposite Party](https://indiankanoon.org/doc/110430925/) | Orissa HC · 13 February, 2025 | Cheating (IPC 420) | custody 7 yrs | – | bail granted | 8+0 = **8** |
| 32 | [Basudev Behera vs State Of Odisha ....... Opposite Party](https://indiankanoon.org/doc/97708254/) | Orissa HC · 13 February, 2025 | Cheating (IPC 420) | custody 7 yrs | – | bail granted | 8+0 = **8** |
| 33 | [Mahender Chawla vs State Nct Of Delhi](https://indiankanoon.org/doc/16124318/) | Delhi HC · 30 April, 2026 | Cheating (IPC 420) | – | – | disposed of | 8+0 = **8** |
| 34 | [Money Circulation Scheme (Banning) Act vs In Re: Sk. Jasim Hossain & A](https://indiankanoon.org/doc/50191792/) | Calcutta HC (Appellete Side) · 2 September, 2019 | Cheating (IPC 420) | custody 3 yrs | – | bail granted | 8+0 = **8** |
| 35 | [Anil Shivajirao Bhosale vs Directorate Of Enforcement](https://indiankanoon.org/doc/19967627/) | Bombay HC · 24 January, 2025 | Cheating (IPC 420) | custody 4 yrs | – | bail granted | 8+0 = **8** |
| 36 | [Pradeep Kumar Sethy vs State Of Odisha .... Opp. Party](https://indiankanoon.org/doc/3125340/) | Orissa HC · 17 December, 2021 | Cheating (IPC 420) | – | – | bail granted | 8+0 = **8** |
| 37 | [Md. Sahabuddin Baig vs The Union Of India Through C.B.I./Spe](https://indiankanoon.org/doc/67417667/) | Jharkhand HC · 22 June, 2021 | Cheating (IPC 420) | custody 0.42 yrs | – | bail granted | 8+0 = **8** |
| 38 | [Rishabh Gehlot vs State (Nct Of Delhi)](https://indiankanoon.org/doc/40078885/) | Delhi HC · 13 April, 2026 | Cheating (IPC 420) | – | – | bail granted | 8+0 = **8** |
| 39 | [Doso Isofar @ Donts Austin vs The State Of Madhya Pradesh](https://indiankanoon.org/doc/102736763/) | Madhya Pradesh HC · 28 August, 2024 | Cheating (IPC 420) | – | – | bail granted | 8+0 = **8** |
| 40 | [Jaiprakash vs State Of U.P.](https://indiankanoon.org/doc/140418341/) | Allahabad HC · 5 August, 2025 | Cheating (IPC 420) | custody 1 yrs | – | bail granted | 8+0 = **8** |
| 41 | [Sunil Kumar vs State Of U.P.](https://indiankanoon.org/doc/130280712/) | Allahabad HC · 5 August, 2025 | Cheating (IPC 420) | – | – | bail granted | 8+0 = **8** |
| 42 | [Chandan Kumar Yadav vs State Of U.P.](https://indiankanoon.org/doc/107264150/) | Allahabad HC · 5 August, 2025 | Cheating (IPC 420) | – | – | bail granted | 8+0 = **8** |
| 43 | [Thana Singh vs Central Bureau Of Narcotics](https://indiankanoon.org/doc/63332651/) | Supreme Court · 23 January, 2013 | NDPS small qty | – | – | see judgment | 4+0 = **4** |
| 44 | [Tamizharasi And Another vs Assistant Director, Narcotic Control ...](https://indiankanoon.org/doc/861489/) | Madras HC · 14 December, 1994 | NDPS small qty | – | – | bail granted | 4+0 = **4** |
| 45 | [Mohd. Hakim vs State](https://indiankanoon.org/doc/188935138/) | Delhi HC · 6 October, 2021 | NDPS small qty | custody 12 yrs | – | bail granted | 4+0 = **4** |
| 46 | [Harshad Purshottam Mehta vs The State Of Maharashtra](https://indiankanoon.org/doc/156533561/) | Bombay HC · 12 March, 2020 | Cheque bounce (NI 138) | custody 4 yrs | – | see judgment | 4+0 = **4** |
| 47 | [Mohammad Saber vs State Of Nct Of Delhi](https://indiankanoon.org/doc/158743451/) | Delhi HC · 25 April, 2023 | NDPS small qty | – | – | petition allowed | 4+0 = **4** |
| 48 | [Sukanya Shantha vs Union Of India](https://indiankanoon.org/doc/137753759/) | Supreme Court · 3 October, 2024 | civil | – | death | disposed of | 0+0 = **0** |
| 49 | [M. Sivasankar vs Union Of India](https://indiankanoon.org/doc/181692501/) | Kerala HC · 25 January, 2021 | civil | – | – | bail granted | 0+0 = **0** |
| 50 | [State Of Punjab vs Bachittar Singh Lal Singh And Ors.](https://indiankanoon.org/doc/832811/) | Punjab-Haryana HC · 13 September, 1971 | civil | – | death | bail granted | 0+0 = **0** |
| 51 | [Harkanth vs State Of M.P.](https://indiankanoon.org/doc/66209750/) | Madhya Pradesh HC · 9 November, 2021 | civil | custody 0.5 yrs | – | see judgment | 0+0 = **0** |
| 52 | [Tara Chand vs . Cbi](https://indiankanoon.org/doc/15317590/) | Himachal Pradesh HC · 7 July, 2023 | civil | – | 7 yrs | disposed of | 0+0 = **0** |
| 53 | [Pawan Kumar vs Inspector (Preventive)](https://indiankanoon.org/doc/143084077/) | Punjab-Haryana HC · 5 March, 2025 | civil | custody 4 yrs | – | bail granted | 0+0 = **0** |
| 54 | [Nitesh Raghunath Lahange vs State Of Maharashtra And Anr](https://indiankanoon.org/doc/73871200/) | Bombay HC · 17 March, 2025 | civil | custody 3 yrs | – | bail granted | 0+0 = **0** |
| 55 | [Aadya Prasad Tewari vs State Of U.P. And Another](https://indiankanoon.org/doc/42344785/) | Allahabad HC · 14 October, 2025 | civil | – | – | bail refused | 0+0 = **0** |
| 56 | [Him Singh Alias Hem Singh vs State Of Himachal Pradesh](https://indiankanoon.org/doc/197131586/) | Himachal Pradesh HC · 17 April, 2026 | civil | custody 4 yrs | 11 yrs | bail granted | 0+0 = **0** |
| 57 | [Saikat Talapatra vs The State Of Tripura](https://indiankanoon.org/doc/195821603/) | Tripura HC · 28 April, 2026 | civil | – | – | appeal dismissed (conviction upheld) | 0+0 = **0** |

### Domestic violence and dowry (58 judgments)

| # | Case | Court · date | Main charge | Facts found | Sentence | Outcome | Points |
|---|---|---|---|---|---|---|---|
| 1 | [K.V. Prakash Babu vs State Of Karnataka](https://indiankanoon.org/doc/33506004/) | Supreme Court · 22 November, 2016 | Murder (IPC 302) | accused in position of trust, burns / suicide / threat to life, dowry demand | – | appeal allowed (relief to accused) | 20+12 = **32** |
| 2 | [Sukanti Moharana vs State Of Orissa](https://indiankanoon.org/doc/462366/) | Supreme Court · 29 July, 2009 | Murder (IPC 302) | burns / suicide / threat to life, dowry demand | 10 yrs | appeal dismissed (conviction upheld) | 20+8 = **28** |
| 3 | [Rakesh Kumar & Another vs State Of Himachal Pradesh](https://indiankanoon.org/doc/98014582/) | Himachal Pradesh HC · 8 April, 2015 | Murder (IPC 302) | burns / suicide / threat to life, dowry demand | – | appeal allowed (relief to accused) | 20+8 = **28** |
| 4 | [Abasaheb Yadav Honmane And Ashwini ... vs The State Of Maharashtra](https://indiankanoon.org/doc/1365975/) | Bombay HC · 12 March, 2008 | Rape (IPC 376) | burns / suicide / threat to life, dowry demand | 5 yrs | see judgment | 20+8 = **28** |
| 5 | [Dinesh Kumar Kalidas Patel vs The State Of Gujarat](https://indiankanoon.org/doc/6784887/) | Supreme Court · 12 February, 2018 | Murder (IPC 302) | burns / suicide / threat to life, dowry demand | – | appeal allowed (relief to accused) | 20+8 = **28** |
| 6 | [Nagarik Suraksha Sanhita vs State Of Odisha](https://indiankanoon.org/doc/101916956/) | Orissa HC · 31 July, 2026 | Dowry death (IPC 304B) | burns / suicide / threat to life, dowry demand | 10 yrs | appeal allowed (relief to accused) | 17+8 = **25** |
| 7 | [Criminal Procedure Code vs State Of Odisha](https://indiankanoon.org/doc/22942655/) | Orissa HC · 22 May, 2026 | Dowry death (IPC 304B) | burns / suicide / threat to life, dowry demand | 7 yrs | appeal dismissed (conviction upheld) | 17+8 = **25** |
| 8 | [Devaraju vs State Of Karnataka](https://indiankanoon.org/doc/123473175/) | Karnataka HC · 9 January, 2026 | Dowry death (IPC 304B) | burns / suicide / threat to life, dowry demand | – | appeal allowed (relief to accused) | 17+8 = **25** |
| 9 | [Gananath Pattnaik vs State Of Orissa](https://indiankanoon.org/doc/301037/) | Supreme Court · 6 February, 2002 | Dowry death (IPC 304B) | burns / suicide / threat to life, dowry demand | – | appeal allowed (relief to accused) | 17+8 = **25** |
| 10 | [Chunni Lal Pd.Sah @ Chunilal & Anr vs The State Of Bihar](https://indiankanoon.org/doc/70841784/) | Patna HC · 21 June, 2013 | Attempt to murder (IPC 307) | burns / suicide / threat to life, dowry demand | 5 yrs | appeal allowed (relief to accused) | 17+8 = **25** |
| 11 | [Jasvinder Saini & Ors vs State(Govt.Of Nct Of Delhi)](https://indiankanoon.org/doc/64642819/) | Supreme Court · 2 July, 2013 | Murder (IPC 302) | dowry demand | life | appeal allowed (relief to accused) | 20+2 = **22** |
| 12 | [Kailash Sethi vs State Of Orissa](https://indiankanoon.org/doc/199634937/) | Orissa HC · 10 November, 2023 | Dowry death (IPC 304B) | dowry demand | – | appeal allowed (relief to accused) | 17+2 = **19** |
| 13 | [Pradeep Behera @ Pradip vs State Of Odisha](https://indiankanoon.org/doc/175670506/) | Orissa HC · 10 September, 2025 | Dowry death (IPC 304B) | dowry demand | – | bail granted | 17+2 = **19** |
| 14 | [State Of U.P. vs Kuldeep, Pradeep, Deepak Sons Of Sri Om ...](https://indiankanoon.org/doc/264438/) | Allahabad HC · 23 July, 2007 | Dowry death (IPC 304B) | dowry demand | – | appeal allowed (relief to accused) | 17+2 = **19** |
| 15 | [Discussion On The Demand For Grants No. 104 Under The Control Of The M](https://indiankanoon.org/doc/1185983/) | Lok Sabha Debates · 23 July, 2009 | civil | victim under 12, burns / suicide / threat to life, dowry demand | – | see judgment | 0+12 = **12** |
| 16 | [Raj Kumar Khanna vs The State (Nct Of Delhi) And Ors.](https://indiankanoon.org/doc/1045131/) | Delhi HC · 15 October, 2001 | Cruelty (IPC 498A) | burns / suicide / threat to life, dowry demand, Rs 25,000/month | – | see judgment | 4+8 = **12** |
| 17 | [Pinakin Mahipatray Rawal vs State Of Gujarat](https://indiankanoon.org/doc/170814796/) | Supreme Court · 9 September, 2013 | Cruelty (IPC 498A) | burns / suicide / threat to life, dowry demand | – | appeal allowed (relief to accused) | 4+8 = **12** |
| 18 | [Ghusabhai Raisangbhai Chorasiya & Ors vs State Of Gujarat](https://indiankanoon.org/doc/62278047/) | Supreme Court · 18 February, 2015 | Cruelty (IPC 498A) | burns / suicide / threat to life, dowry demand | – | appeal allowed (relief to accused) | 4+8 = **12** |
| 19 | [Vinod Dua vs Union Of India](https://indiankanoon.org/doc/50969306/) | Supreme Court · 3 June, 2021 | Cruelty (IPC 498A) | dowry demand, minor child dependant | – | petition allowed | 4+5 = **9** |
| 20 | [Manjulata Panda vs State Of Odisha & Ors. .... Opposite ...](https://indiankanoon.org/doc/156299532/) | Orissa HC · 17 April, 2026 | civil | burns / suicide / threat to life, dowry demand | – | petition allowed | 0+8 = **8** |
| 21 | [Mangat Ram vs State Of Haryana](https://indiankanoon.org/doc/47379535/) | Supreme Court · 27 March, 2014 | civil | burns / suicide / threat to life, dowry demand | 3 yrs | appeal allowed (relief to accused) | 0+8 = **8** |
| 22 | [State Of Himachal Pradesh vs Sanjeev Kumar](https://indiankanoon.org/doc/139247006/) | Himachal Pradesh HC · 24 August, 2016 | civil | burns / suicide / threat to life, dowry demand | – | appeal allowed (relief to accused) | 0+8 = **8** |
| 23 | [Martand Shardul vs Meera Kanungo](https://indiankanoon.org/doc/92407390/) | Supreme Court - Daily Orders · 25 September, 2026 | Cruelty (IPC 498A) | dowry demand | – | disposed of | 4+2 = **6** |
| 24 | [Martand Shardul And Others vs State Of Odisha And Another](https://indiankanoon.org/doc/4747358/) | Orissa HC · 13 October, 2026 | Cruelty (IPC 498A) | dowry demand | – | disposed of | 4+2 = **6** |
| 25 | [Dibya Kishore Patel vs M/O Water Resources](https://indiankanoon.org/doc/166710594/) | Central Administrative Tribunal - Delhi · 28 April, 2016 | Cruelty (IPC 498A) | dowry demand | 1 yrs | appeal allowed (relief to accused) | 4+2 = **6** |
| 26 | [B.S. Joshi & Ors vs State Of Haryana & Anr](https://indiankanoon.org/doc/469138/) | Supreme Court · 13 March, 2003 | Cruelty (IPC 498A) | dowry demand | – | appeal allowed (relief to accused) | 4+2 = **6** |
| 27 | [Dayawati vs Yogesh Kumar Gosain](https://indiankanoon.org/doc/171370472/) | Delhi HC · 17 October, 2017 | Cheque bounce (NI 138) | dowry demand | – | see judgment | 4+2 = **6** |
| 28 | [Hiral P. Harsora And Ors vs Kusum Narottamdas Harsora And Ors](https://indiankanoon.org/doc/114237665/) | Supreme Court · 6 October, 2016 | Cruelty (IPC 498A) | dowry demand, Rs 5,000/month | – | appeal allowed (relief to accused) | 4+2 = **6** |
| 29 | [Ami Chand vs State Of Himachal Pradesh](https://indiankanoon.org/doc/154536113/) | Himachal Pradesh HC · 14 September, 2020 | Cruelty (IPC 498A) | dowry demand | – | see judgment | 4+2 = **6** |
| 30 | [Kshitindra Mohan Mishra vs Smt. Amrita Shukla](https://indiankanoon.org/doc/185668769/) | Madhya Pradesh HC · 9 December, 2021 | civil | dowry demand, minor child dependant, Rs 45,000/month | – | see judgment | 0+5 = **5** |
| 31 | [Giridhari Nath vs Mamitarani Sutar](https://indiankanoon.org/doc/10452565/) | Orissa HC · 15 November, 2016 | civil | dowry demand, minor child dependant | – | petition dismissed | 0+5 = **5** |
| 32 | [Shikha vs State Of Odisha](https://indiankanoon.org/doc/66651166/) | Supreme Court · 28 September, 2026 | Cruelty (IPC 498A) | – | – | disposed of | 4+0 = **4** |
| 33 | [Unknown vs Ranee Surnomoye Dossee; The Privy ...](https://indiankanoon.org/doc/1196604/) | Allahabad HC ·  | civil | accused in position of trust | – | see judgment | 0+4 = **4** |
| 34 | [Sri Asutosh Mohapatra And Others vs Smt. Jyoti Panda @ Mohapatra And .](https://indiankanoon.org/doc/45436872/) | Orissa HC · 11 April, 2023 | Cruelty (IPC 498A) | – | – | disposed of | 4+0 = **4** |
| 35 | [Binay Kumar Sahani vs Meera Sahani & Ors. .... Opposite Party ...](https://indiankanoon.org/doc/165894631/) | Orissa HC · 14 February, 2025 | civil | minor child dependant, Rs 20,000/month | – | petition dismissed | 0+3 = **3** |
| 36 | [Krushna Chandra Pattnayak vs Swagatika Swain @ Kaberi Swain .... ...](https://indiankanoon.org/doc/80239614/) | Orissa HC · 13 March, 2024 | civil | dowry demand, Rs 3,000/month | – | see judgment | 0+2 = **2** |
| 37 | [Dr.P.Pathmanathan vs Tmt.V.Monica](https://indiankanoon.org/doc/86721897/) | Madras HC ·  | civil | dowry demand | – | see judgment | 0+2 = **2** |
| 38 | [Dr.P.Pathmanathan vs Tmt.V.Monica](https://indiankanoon.org/doc/85423024/) | Madras HC ·  | civil | dowry demand | – | see judgment | 0+2 = **2** |
| 39 | [Dr.P.Pathmanathan vs Tmt.V.Monica](https://indiankanoon.org/doc/66169208/) | Madras HC ·  | civil | dowry demand | – | see judgment | 0+2 = **2** |
| 40 | [Afr vs Mrs.Swatishree Das : Opp.Party](https://indiankanoon.org/doc/80151857/) | Orissa HC · 12 January, 2022 | civil | dowry demand | – | see judgment | 0+2 = **2** |
| 41 | [Subash Chandra Panda vs State Of Odisha & Ors .... Opposite Party ...](https://indiankanoon.org/doc/138537481/) | Orissa HC · 15 May, 2026 | civil | dowry demand | – | petition dismissed | 0+2 = **2** |
| 42 | [Durga Das Panigrahi And Others vs Sweta Mishra .... Opposite Parties](https://indiankanoon.org/doc/140307319/) | Orissa HC · 15 May, 2023 | civil | dowry demand | – | petition allowed | 0+2 = **2** |
| 43 | [Mita Das vs Sumanta Dash & Ors. ....... Opposite ...](https://indiankanoon.org/doc/5658719/) | Orissa HC · 1 February, 2024 | civil | dowry demand, Rs 5,000/month | – | disposed of | 0+2 = **2** |
| 44 | [Sk. Sadab Kadir & Others vs Saher Saniya ...Opp. Party](https://indiankanoon.org/doc/61330729/) | Orissa HC · 1 December, 2023 | civil | dowry demand | – | petition dismissed | 0+2 = **2** |
| 45 | [Arnesh Kumar vs State Of Bihar & Anr](https://indiankanoon.org/doc/2982624/) | Supreme Court · 2 July, 2014 | civil | dowry demand | – | see judgment | 0+2 = **2** |
| 46 | [B.R. Kapoor vs State Of Tamil Nadu And Anr](https://indiankanoon.org/doc/27274070/) | Supreme Court · 21 September, 2001 | civil | dowry demand | 3 yrs | disposed of | 0+2 = **2** |
| 47 | [B.R. Kapoor vs State Of Tamil Nadu And Anr](https://indiankanoon.org/doc/499867/) | Supreme Court · 21 September, 2001 | civil | dowry demand | 3 yrs | see judgment | 0+2 = **2** |
| 48 | [Public Interest Foundation vs Union Of India](https://indiankanoon.org/doc/146283621/) | Supreme Court · 25 September, 2018 | civil | dowry demand | – | disposed of | 0+2 = **2** |
| 49 | [M.Muruganandam vs M.Megala](https://indiankanoon.org/doc/485515/) | Madras HC · 2 December, 2010 | civil | – | – | petition dismissed | 0+0 = **0** |
| 50 | [Sudhannya K.N vs Umasanker Valsan](https://indiankanoon.org/doc/48493552/) | Kerala HC · 7 September, 2012 | civil | – | – | appeal allowed (relief to accused) | 0+0 = **0** |
| 51 | [Raju Narayana Swamy vs Beena .M.D](https://indiankanoon.org/doc/183211531/) | Kerala HC · 21 October, 2016 | civil | – | – | disposed of | 0+0 = **0** |
| 52 | [Tejasmita Mohapatra vs Lt. Col. Soumya Ranjan Pati & Ors. .... ...](https://indiankanoon.org/doc/56379307/) | Orissa HC · 8 February, 2024 | civil | Rs 15,000/month | – | see judgment | 0+0 = **0** |
| 53 | [Tejasmita Mohapatra vs Lt. Col. Soumya Ranjan Pati & Ors. .... ...](https://indiankanoon.org/doc/50656699/) | Orissa HC · 8 February, 2024 | civil | Rs 15,000/month | – | see judgment | 0+0 = **0** |
| 54 | [Pradeep Kumar Das vs Deeptimayee Das @ Puthal ... Opposite ...](https://indiankanoon.org/doc/130968199/) | Orissa HC · 26 October, 2022 | civil | – | – | disposed of | 0+0 = **0** |
| 55 | [Kasturi vs Subhas](https://indiankanoon.org/doc/195470812/) | Karnataka HC · 3 August, 2017 | civil | Rs 10,000/month | – | see judgment | 0+0 = **0** |
| 56 | [Sidharth Kumar Mohanty vs Rojalin Dehury](https://indiankanoon.org/doc/9390770/) | Orissa HC · 6 July, 2026 | civil | – | – | see judgment | 0+0 = **0** |
| 57 | [Binod Bihari Tripathy & Another vs Pravati Rani Tripathy & Others ....](https://indiankanoon.org/doc/92896080/) | Orissa HC · 29 July, 2013 | civil | – | – | disposed of | 0+0 = **0** |
| 58 | [Jogendra Kumar Behera vs Namita Behera .... Opposite Party](https://indiankanoon.org/doc/14476163/) | Orissa HC · 12 November, 2025 | civil | – | – | disposed of | 0+0 = **0** |

### Maintenance (wife, children, parents) (60 judgments)

| # | Case | Court · date | Main charge | Facts found | Sentence | Outcome | Points |
|---|---|---|---|---|---|---|---|
| 1 | [Abdul Latif Mondal vs Anuwara Khatun And Anr.](https://indiankanoon.org/doc/1640299/) | Calcutta HC · 7 December, 2001 | Cruelty (IPC 498A) | minor child dependant, Rs 800/month | – | see judgment | 4+3 = **7** |
| 2 | [Ranjeet Singh vs Neetu Singh](https://indiankanoon.org/doc/88103676/) | Allahabad HC · 23 April, 2026 | Cruelty (IPC 498A) | Rs 5,000/month | – | see judgment | 4+0 = **4** |
| 3 | [Pathan Bibi Razia vs The State Of Andhra Pradesh](https://indiankanoon.org/doc/109329437/) | Andhra Pradesh HC - Amravati · 10 September, 2026 | Cruelty (IPC 498A) | Rs 25,000/month | – | disposed of | 4+0 = **4** |
| 4 | [Bharti Yogi vs Dheeraj Barod](https://indiankanoon.org/doc/176500563/) | Madhya Pradesh HC · 13 January, 2017 | civil | minor child dependant, Rs 500/month | – | see judgment | 0+3 = **3** |
| 5 | [Padmaja Sahoo And Another vs Himanshu Bhusan Sahu .... Opp. Party](https://indiankanoon.org/doc/162464237/) | Orissa HC · 13 November, 2023 | civil | minor child dependant, Rs 10,000/month | – | petition dismissed | 0+3 = **3** |
| 6 | [Rajnesh vs Neha](https://indiankanoon.org/doc/117541087/) | Supreme Court · 4 November, 2020 | civil | minor child dependant, Rs 15,000/month | – | see judgment | 0+3 = **3** |
| 7 | [Rajdeep Singh vs Rajsher Singh](https://indiankanoon.org/doc/49254890/) | Punjab-Haryana HC · 19 July, 2024 | civil | minor child dependant, Rs 35,000/month | – | appeal allowed (relief to accused) | 0+3 = **3** |
| 8 | [Laxmanbhai Karsanbhai Chauhan vs State Of Gujarat](https://indiankanoon.org/doc/112987667/) | Gujarat HC · 10 July, 2024 | civil | minor child dependant | – | disposed of | 0+3 = **3** |
| 9 | [Smt. Poonam Devi vs Narendra Kumar](https://indiankanoon.org/doc/153136751/) | Allahabad HC · 26 May, 2022 | civil | minor child dependant, Rs 5,000/month | – | see judgment | 0+3 = **3** |
| 10 | [Smt Sheela @ Shaili vs State Of U.P. And Another](https://indiankanoon.org/doc/132259974/) | Allahabad HC · 12 December, 2024 | civil | minor child dependant, Rs 5,000/month | – | see judgment | 0+3 = **3** |
| 11 | [Rukmani Sutar vs Suryakanta Sutar ... ... Opp. Party](https://indiankanoon.org/doc/134542628/) | Orissa HC · 24 March, 2026 | civil | minor child dependant | – | petition allowed | 0+3 = **3** |
| 12 | [Manjit Singh vs State Of Punjab And Another](https://indiankanoon.org/doc/156904478/) | Punjab-Haryana HC · 23 January, 2023 | civil | minor child dependant | – | petition dismissed | 0+3 = **3** |
| 13 | [Subhasish Tripathy vs Vandana Acharya And](https://indiankanoon.org/doc/35685553/) | Orissa HC · 17 July, 2026 | civil | minor child dependant, Rs 10,000/month | – | disposed of | 0+3 = **3** |
| 14 | [K. Kanika Raju vs K. Silpa And Another .... Opp. Parties](https://indiankanoon.org/doc/11358345/) | Orissa HC · 20 August, 2024 | civil | minor child dependant, Rs 7,000/month | – | petition dismissed | 0+3 = **3** |
| 15 | [Bibhuti Bhusan Prusty vs Rojalin Prusty And Another .... Opp. ...](https://indiankanoon.org/doc/94433908/) | Orissa HC · 27 February, 2024 | civil | minor child dependant, Rs 3,000/month | – | petition allowed | 0+3 = **3** |
| 16 | [Prabhati Sahu And Another vs Anup Kumar Sahu .... Opp. Party](https://indiankanoon.org/doc/168268318/) | Orissa HC · 24 July, 2023 | civil | minor child dependant | – | appeal allowed (relief to accused) | 0+3 = **3** |
| 17 | [Sreerekha Pattanaik And vs Umesh Chandra Mohanty .... Opp. Party](https://indiankanoon.org/doc/156872282/) | Orissa HC · 3 February, 2026 | civil | minor child dependant | – | see judgment | 0+3 = **3** |
| 18 | [Smt Sunita vs State Of U.P. And Another](https://indiankanoon.org/doc/12786456/) | Allahabad HC · 16 October, 2026 | civil | minor child dependant, Rs 300/month | – | disposed of | 0+3 = **3** |
| 19 | [Shahina Alam Of vs H](https://indiankanoon.org/doc/63859987/) | Himachal Pradesh HC · 26 November, 2026 | civil | minor child dependant | – | petition dismissed | 0+3 = **3** |
| 20 | [Varghese Kuruvila @ Sunny Kuruvila vs Annie Varghese](https://indiankanoon.org/doc/4672773/) | Kerala HC · 29 October, 2025 | civil | minor child dependant, Rs 60,000/month | – | appeal allowed (relief to accused) | 0+3 = **3** |
| 21 | [Gautom Mazumdar vs The State Of Assam And Anr](https://indiankanoon.org/doc/27333980/) | Gauhati HC · 23 November, 2026 | civil | minor child dependant, Rs 4,000/month | – | petition dismissed | 0+3 = **3** |
| 22 | [Pooja vs Dinesh Malik](https://indiankanoon.org/doc/2173934/) | Punjab-Haryana HC · 3 September, 2026 | civil | minor child dependant | – | petition allowed | 0+3 = **3** |
| 23 | [Suresh Kumawat vs State Of Rajasthan](https://indiankanoon.org/doc/151781142/) | Rajasthan HC - Jodhpur · 6 October, 2026 | civil | minor child dependant | – | disposed of | 0+3 = **3** |
| 24 | [Neha Alias Pooja vs Sonu](https://indiankanoon.org/doc/112935358/) | Punjab-Haryana HC · 8 September, 2026 | civil | minor child dependant | – | petition allowed | 0+3 = **3** |
| 25 | [Smt. Khushaboo vs State Of U.P. And Another](https://indiankanoon.org/doc/108415359/) | Allahabad HC · 26 October, 2026 | civil | minor child dependant | – | disposed of | 0+3 = **3** |
| 26 | [Xxxxxxxxxxxx vs Xxxxxxxxxxxx](https://indiankanoon.org/doc/8873408/) | Punjab-Haryana HC · 25 March, 2026 | civil | minor child dependant | – | disposed of | 0+3 = **3** |
| 27 | [Dileep Kumar Vishwakarma vs State Of U.P. And 2 Others](https://indiankanoon.org/doc/187229530/) | Allahabad HC · 12 November, 2026 | civil | minor child dependant, Rs 100,000/month | – | see judgment | 0+3 = **3** |
| 28 | [Rajendra Singh vs State Of U.P. And Another](https://indiankanoon.org/doc/75839578/) | Allahabad HC · 6 November, 2026 | civil | minor child dependant, Rs 8,000/month | – | appeal allowed (relief to accused) | 0+3 = **3** |
| 29 | [N.Priyalekshmi vs M.Thirumalai](https://indiankanoon.org/doc/163331278/) | Madras HC · 27 November, 2026 | civil | minor child dependant, Rs 31,000/month | – | appeal allowed (relief to accused) | 0+3 = **3** |
| 30 | [V.Sudharshan vs M.R.Nandhini](https://indiankanoon.org/doc/97380948/) | Madras HC · 10 November, 2026 | civil | minor child dependant, Rs 32,000/month | – | petition dismissed | 0+3 = **3** |
| 31 | [Page No.# 1/ vs Smti Rani Kumari Gupta](https://indiankanoon.org/doc/21187596/) | Gauhati HC · 28 January, 2026 | civil | minor child dependant | – | petition dismissed | 0+3 = **3** |
| 32 | [Sheney P vs Jayaprakash E.P](https://indiankanoon.org/doc/1136043/) | Kerala HC · 27 January, 2025 | civil | minor child dependant | – | appeal allowed (relief to accused) | 0+3 = **3** |
| 33 | [Jayaprakash E.P vs Sheney P](https://indiankanoon.org/doc/31317251/) | Kerala HC · 27 January, 2025 | civil | minor child dependant | – | appeal allowed (relief to accused) | 0+3 = **3** |
| 34 | [Jayapakash Jena vs Ranu Mallick](https://indiankanoon.org/doc/44621796/) | Orissa HC · 21 July, 2026 | civil | Rs 30,000/month | – | see judgment | 0+0 = **0** |
| 35 | [Unknown vs State Of Odisha &Anr. .... Opp. Party (S)](https://indiankanoon.org/doc/33030140/) | Orissa HC · 27 February, 2026 | civil | Rs 1,200/month | – | petition dismissed | 0+0 = **0** |
| 36 | [Dillip Kumar Das vs Chandan Behera .... Opp. Party](https://indiankanoon.org/doc/73916848/) | Orissa HC · 15 March, 2024 | civil | Rs 3,000/month | – | petition dismissed | 0+0 = **0** |
| 37 | [Ghanashyam Rout @ Jhuna vs Jhili Rout @ Maharana .... Opp. Party](https://indiankanoon.org/doc/172272408/) | Orissa HC · 20 July, 2023 | civil | Rs 3,000/month | – | appeal allowed (relief to accused) | 0+0 = **0** |
| 38 | [Chandrakant Gangaram Gawade vs Sulochana Chandrakant Gawade And ...](https://indiankanoon.org/doc/1456927/) | Bombay HC · 13 December, 1995 | civil | – | – | petition dismissed | 0+0 = **0** |
| 39 | [Sukhdev Kumar Bawa vs Naresh Rani](https://indiankanoon.org/doc/124031910/) | Punjab-Haryana HC · 8 March, 2011 | civil | – | – | see judgment | 0+0 = **0** |
| 40 | [Smt. Gita W/O Chandrashekhar Pandit vs Shri Chaqndrashekhar S/O Ramesh](https://indiankanoon.org/doc/753472/) | Bombay HC · 20 January, 2009 | civil | Rs 500/month | – | see judgment | 0+0 = **0** |
| 41 | [Lt. Col. Mukul Chauhan vs Union Of India & Ors. .... Opposite Party ..](https://indiankanoon.org/doc/21081610/) | Orissa HC · 16 August, 2024 | civil | – | – | disposed of | 0+0 = **0** |
| 42 | [Prasad Choudhury vs Sasmita Sahoo ..... Opp. Party](https://indiankanoon.org/doc/31623416/) | Orissa HC · 3 January, 2022 | civil | – | – | petition allowed | 0+0 = **0** |
| 43 | [Bhagyadhar Mohapatra vs Janaki Mohapatra](https://indiankanoon.org/doc/47991862/) | Orissa HC · 17 July, 2026 | civil | Rs 16,500/month | – | see judgment | 0+0 = **0** |
| 44 | [Omm Prakasha Satapathy vs Purnima Panda](https://indiankanoon.org/doc/3196945/) | Orissa HC · 24 June, 2026 | civil | – | – | see judgment | 0+0 = **0** |
| 45 | [Smt. Tagori Hatui (Biswas) vs Sri Srikanta Hatui](https://indiankanoon.org/doc/13938054/) | Calcutta HC (Appellete Side) · 1 July, 2014 | civil | – | – | appeal allowed (relief to accused) | 0+0 = **0** |
| 46 | [Rajendra Behera vs Srimati Behera .... Opp. Party](https://indiankanoon.org/doc/65630639/) | Orissa HC · 27 August, 2024 | civil | Rs 5,000/month | – | appeal allowed (relief to accused) | 0+0 = **0** |
| 47 | [Karamanga Mahakud vs Rama Chandra Karua .... Opp. Party](https://indiankanoon.org/doc/178512190/) | Orissa HC · 5 July, 2023 | civil | – | – | petition dismissed | 0+0 = **0** |
| 48 | [Nushrat Bari vs Mohammed Aala .... Opp. Party](https://indiankanoon.org/doc/178169656/) | Orissa HC · 20 July, 2023 | civil | Rs 300,000/month | – | petition dismissed | 0+0 = **0** |
| 49 | [Shri Suraj Chetry vs Smti. Nayanmoni Choudhury](https://indiankanoon.org/doc/72283832/) | Gauhati HC · 21 August, 2026 | civil | – | – | petition dismissed | 0+0 = **0** |
| 50 | [Crl.Pet./525/2025](https://indiankanoon.org/doc/31164157/) | Gauhati HC · 27 January, 2026 | civil | – | – | see judgment | 0+0 = **0** |
| 51 | [Divya Bhatia vs Mohit Sama](https://indiankanoon.org/doc/75048461/) | Punjab-Haryana HC · 9 September, 2026 | civil | – | – | petition allowed | 0+0 = **0** |
| 52 | [Manaly Pani vs Chiranjib Mishra ....... Opposite ...](https://indiankanoon.org/doc/130967705/) | Orissa HC · 12 September, 2025 | civil | – | – | disposed of | 0+0 = **0** |
| 53 | [Manaly Pani vs Chiranjib Mishra ....... Opposite ...](https://indiankanoon.org/doc/156620104/) | Orissa HC · 12 September, 2025 | civil | – | – | disposed of | 0+0 = **0** |
| 54 | [Manaly Pani vs Chiranjib Mishra ....... Opposite ...](https://indiankanoon.org/doc/124456383/) | Orissa HC · 12 September, 2025 | civil | – | – | disposed of | 0+0 = **0** |
| 55 | [Smt. Chandani Devi @ Suman vs Amit Kmar](https://indiankanoon.org/doc/27886715/) | Allahabad HC · 16 April, 2025 | civil | – | – | petition allowed | 0+0 = **0** |
| 56 | [Deevesh Devi vs State Of U.P. And Another](https://indiankanoon.org/doc/24728043/) | Allahabad HC · 6 October, 2026 | civil | – | – | disposed of | 0+0 = **0** |
| 57 | [Chandra Prakash Vishwakarma vs Smt Poonam Vishwakarma](https://indiankanoon.org/doc/48844149/) | Madhya Pradesh HC · 18 April, 2026 | civil | Rs 6,000/month | – | appeal allowed (relief to accused) | 0+0 = **0** |
| 58 | [Court On Its Own Motion vs State Govt. Of Nct Of Delhi](https://indiankanoon.org/doc/20523856/) | Delhi HC - Orders · 20 July, 2026 | civil | – | – | see judgment | 0+0 = **0** |
| 59 | [Mayuriben W/O Sandipkumar Panchal D/O ... vs Sandipkumar Balmukesh Pan](https://indiankanoon.org/doc/163325223/) | Gujarat HC · 17 February, 2026 | civil | victim 6 yrs, Rs 30,000/month | – | disposed of | 0+0 = **0** |
| 60 | [Dr. Deepak Padhi vs Gayatri Panda .... Opp. Party (S)](https://indiankanoon.org/doc/134386433/) | Orissa HC · 31 March, 2026 | civil | Rs 20,000/month | – | petition dismissed | 0+0 = **0** |

### Motor accidents (56 judgments)

| # | Case | Court · date | Main charge | Facts found | Sentence | Outcome | Points |
|---|---|---|---|---|---|---|---|
| 1 | [Gopal Ansal vs State (Through Central Bureau Of ...](https://indiankanoon.org/doc/170049965/) | Delhi HC · 19 December, 2008 | Murder (IPC 302) | victim died | 7 yrs | disposed of | 20+8 = **28** |
| 2 | [Satnam Singh vs State Of Rajasthan](https://indiankanoon.org/doc/845348/) | Supreme Court · 17 December, 1999 | Murder (IPC 302) | victim died | life | appeal allowed (relief to accused) | 20+8 = **28** |
| 3 | [Jithesh vs The State Of Kerala](https://indiankanoon.org/doc/12459013/) | Kerala HC · 12 August, 2020 | Murder (IPC 302) | victim died | – | appeal allowed (relief to accused) | 20+8 = **28** |
| 4 | [The State Of Maharashtra Through Khar ... vs Alister Anthony Pareira](https://indiankanoon.org/doc/1899457/) | Bombay HC · 6 September, 2007 | Attempt to murder (IPC 307) | victim died | life | appeal allowed (relief to accused) | 17+8 = **25** |
| 5 | [Jamanti Devi & Ors vs Maheshwar Rai & Ors (Tata Aig General ...](https://indiankanoon.org/doc/160195235/) | Delhi HC · 19 November, 2022 | Death by negligence (IPC 304A) | victim died, permanent disability, Rs 15,500/month, Rs 1,199,172 | – | see judgment | 8+12 = **20** |
| 6 | [Rashmirekha Tripathy vs The Branch Manager (Legal Claims) ...](https://indiankanoon.org/doc/164414205/) | Supreme Court · 1 July, 2026 | Death by negligence (IPC 304A) | victim died, Rs 150,000/month, Rs 24,100,000 | – | appeal allowed (relief to accused) | 8+8 = **16** |
| 7 | [Hitesh Singh vs Ravi](https://indiankanoon.org/doc/9974667/) | Delhi HC · 17 September, 2026 | Death by negligence (IPC 304A) | victim died, Rs 1,410,589 | – | see judgment | 8+8 = **16** |
| 8 | [Dr. Anoop Kumar Bhattacharya And ... vs National Insurance Co. Ltd.](https://indiankanoon.org/doc/88470154/) | Allahabad HC · 14 December, 2021 | Death by negligence (IPC 304A) | victim died, Rs 50,000/month, Rs 3,350,000 | – | disposed of | 8+8 = **16** |
| 9 | [Pradeep Kumar vs State](https://indiankanoon.org/doc/182701631/) | Delhi District Court · 29 April, 2025 | Death by negligence (IPC 304A) | victim died | – | see judgment | 8+8 = **16** |
| 10 | [Ajay Kumar vs State](https://indiankanoon.org/doc/83361270/) | Delhi District Court · 16 April, 2022 | Death by negligence (IPC 304A) | victim died, Rs 864,000 | – | bail granted | 8+8 = **16** |
| 11 | [State vs . Chander Dutt](https://indiankanoon.org/doc/197285143/) | Delhi District Court · 29 October, 2010 | Death by negligence (IPC 304A) | victim died | 1 yrs | bail granted | 8+8 = **16** |
| 12 | [Bharat Singh vs State](https://indiankanoon.org/doc/122491215/) | Delhi District Court · 7 December, 2011 | Death by negligence (IPC 304A) | victim died, Rs 20,000 | – | appeal allowed (relief to accused) | 8+8 = **16** |
| 13 | [Abdul Subhan vs State (Nct Of Delhi)](https://indiankanoon.org/doc/836797/) | Delhi HC · 27 September, 2006 | Death by negligence (IPC 304A) | victim died | 1 yrs | appeal allowed (relief to accused) | 8+8 = **16** |
| 14 | [State Tr.P.S.Lodhi Colony,New Delhi vs Sanjeev Nanda](https://indiankanoon.org/doc/190237958/) | Supreme Court · 3 August, 2012 | Death by negligence (IPC 304A) | victim died, Rs 850,000 | 5 yrs | appeal allowed (relief to accused) | 8+8 = **16** |
| 15 | [Sushil Ansal vs State Thr.Cbi](https://indiankanoon.org/doc/9513811/) | Supreme Court · 5 March, 2014 | Death by negligence (IPC 304A) | victim died | 7 yrs | appeal dismissed (conviction upheld) | 8+8 = **16** |
| 16 | [State vs Intezar & Anr.](https://indiankanoon.org/doc/83042757/) | Delhi HC · 8 September, 2014 | Death by negligence (IPC 304A) | victim died, Rs 9,000/month | – | disposed of | 8+8 = **16** |
| 17 | [Raj Kumar vs State Of H.P](https://indiankanoon.org/doc/701005/) | Supreme Court · 14 July, 2008 | Death by negligence (IPC 304A) | victim died | 1 yrs | appeal dismissed (conviction upheld) | 8+8 = **16** |
| 18 | [Anandasingh Neggi vs State](https://indiankanoon.org/doc/54727/) | Orissa HC · 9 August, 1968 | Death by negligence (IPC 304A) | victim died | – | appeal allowed (relief to accused) | 8+8 = **16** |
| 19 | [Police Regulations, Calcutta, 1968](https://indiankanoon.org/doc/102439771/) | State of West Bengal - Act ·  | Kidnapping (IPC 363) | victim died, Rs 138/month | – | see judgment | 8+8 = **16** |
| 20 | [Salman Salim Khan vs The State Of Maharashtra](https://indiankanoon.org/doc/148691067/) | Bombay HC · 10 December, 2015 | Death by negligence (IPC 304A) | victim died | 5 yrs | appeal allowed (relief to accused) | 8+8 = **16** |
| 21 | [Mehboob Ali vs State Of Rajasthan](https://indiankanoon.org/doc/1507526/) | Rajasthan HC - Jaipur · 19 March, 2002 | Death by negligence (IPC 304A) | victim died | – | appeal allowed (relief to accused) | 8+8 = **16** |
| 22 | [Bhavanisinh Vaghubha Zala vs State Of Gujarat](https://indiankanoon.org/doc/151559/) | Gujarat HC · 21 April, 2003 | Death by negligence (IPC 304A) | victim died | 1 yrs | appeal dismissed (conviction upheld) | 8+8 = **16** |
| 23 | [The Oriental Insurance Co. Ltd vs Hansrajbhai V. Kodala & Ors](https://indiankanoon.org/doc/190580/) | Supreme Court · 4 April, 2001 | civil | victim died, permanent disability, victim 15 yrs, Rs 250,000 | – | see judgment | 0+12 = **12** |
| 24 | [United India Insurance Co.Ltd. vs Smt.Reeta Devi & Ors.](https://indiankanoon.org/doc/135114145/) | Delhi HC · 4 November, 2008 | civil | victim died, permanent disability, Rs 6,086/month, Rs 994,940 | – | disposed of | 0+12 = **12** |
| 25 | [Urmila Halder vs New India Assurance Co. Ltd. & Ors](https://indiankanoon.org/doc/160830010/) | Calcutta HC (Appellete Side) · 9 August, 2018 | civil | victim died, permanent disability, Rs 504,000 | – | appeal allowed (relief to accused) | 0+12 = **12** |
| 26 | [Kaneez Fatima vs State Of U.P. And 3 Others](https://indiankanoon.org/doc/105991265/) | Allahabad HC · 9 November, 2022 | civil | victim died, permanent disability, Rs 15,000/month, Rs 7,600,000 | – | petition allowed | 0+12 = **12** |
| 27 | [Mohandas Nair S/O E Kumaran Nair vs M/S Vivek Transporters](https://indiankanoon.org/doc/167142014/) | Karnataka HC · 28 March, 2019 | civil | victim died, permanent disability, victim 5 yrs, Rs 7,411,000 | – | see judgment | 0+12 = **12** |
| 28 | [The Manager (Legal) vs Subash Pradhan](https://indiankanoon.org/doc/77669586/) | Orissa HC · 6 January, 2025 | civil | victim died, Rs 2,000,000 | – | appeal allowed (relief to accused) | 0+8 = **8** |
| 29 | [Ramani Mandal And Others vs Brajabandhu Panda](https://indiankanoon.org/doc/180368909/) | Orissa HC · 16 May, 2023 | civil | victim died, Rs 500,000 | – | disposed of | 0+8 = **8** |
| 30 | [Satyananda Sahoo & Another vs Biswajit Pradhan & Another](https://indiankanoon.org/doc/5988452/) | Orissa HC · 20 February, 2024 | civil | victim died | – | appeal allowed (relief to accused) | 0+8 = **8** |
| 31 | [Act vs Santanu Kumar Badpanda &](https://indiankanoon.org/doc/45667963/) | Orissa HC · 13 February, 2026 | civil | victim died, Rs 95,000/month, Rs 3,346,868 | – | appeal allowed (relief to accused) | 0+8 = **8** |
| 32 | [Mukesh Kumar vs Smt. Kamlesh Devi & Ors](https://indiankanoon.org/doc/160483/) | Delhi HC · 11 May, 2011 | civil | victim died | – | appeal allowed (relief to accused) | 0+8 = **8** |
| 33 | [New India Assurance Co Ltd vs Seema Sudam Auti And Ors](https://indiankanoon.org/doc/57762065/) | Bombay HC · 9 June, 2017 | civil | victim died, Rs 7,811,533 | – | disposed of | 0+8 = **8** |
| 34 | [United India Insurance Co Ltd vs Vaneeta & Ors](https://indiankanoon.org/doc/138650500/) | Punjab-Haryana HC · 23 October, 2019 | civil | victim died | – | see judgment | 0+8 = **8** |
| 35 | [The State Of Maharashtra (Through The ... vs Smt. Kamaladevi Kailascha](https://indiankanoon.org/doc/20064738/) | Bombay HC · 15 March, 2017 | civil | victim died, Rs 2,000/month, Rs 1,696,000 | – | disposed of | 0+8 = **8** |
| 36 | [New India Assurance Co. Ltd. And Anr. vs Sandhya Jain And Ors.](https://indiankanoon.org/doc/1458490/) | Himachal Pradesh HC · 23 August, 1999 | civil | victim died, Rs 4,200/month, Rs 6,442,800 | – | see judgment | 0+8 = **8** |
| 37 | [Mann Prakash vs State Of Haryana](https://indiankanoon.org/doc/407197/) | Punjab-Haryana HC · 7 September, 1995 | Death by negligence (IPC 304A) | – | – | disposed of | 8+0 = **8** |
| 38 | [Rajesh Alias Pappu vs State Of Haryana](https://indiankanoon.org/doc/348061/) | Punjab-Haryana HC · 7 September, 1995 | Death by negligence (IPC 304A) | – | – | disposed of | 8+0 = **8** |
| 39 | [Mann Parkash vs State Of Haryana](https://indiankanoon.org/doc/379196/) | Punjab-Haryana HC · 7 September, 1995 | Death by negligence (IPC 304A) | – | – | disposed of | 8+0 = **8** |
| 40 | [Gangadhar Biswal vs State Of Orissa](https://indiankanoon.org/doc/1309825/) | Orissa HC · 17 July, 1989 | Death by negligence (IPC 304A) | – | – | see judgment | 8+0 = **8** |
| 41 | [Karuppaswamy vs State Of Kerala](https://indiankanoon.org/doc/142332631/) | Kerala HC · 20 February, 2004 | civil | victim died | – | see judgment | 0+8 = **8** |
| 42 | [Manjeet Singh vs State (Nct Of Delhi)](https://indiankanoon.org/doc/115488783/) | Delhi District Court · 30 May, 2012 | Death by negligence (IPC 304A) | Rs 2,500 | – | appeal dismissed (conviction upheld) | 8+0 = **8** |
| 43 | [Ladu Kishore Choudhury vs State Of Orissa](https://indiankanoon.org/doc/724344/) | Orissa HC · 11 May, 2000 | civil | victim died | 2 yrs | see judgment | 0+8 = **8** |
| 44 | [Divisional Controller, Msrtc vs Bapu Onkar Chaudhari](https://indiankanoon.org/doc/166212/) | Bombay HC · 13 October, 2003 | civil | permanent disability, Rs 50,000 | – | see judgment | 0+5 = **5** |
| 45 | [Constitution Of India vs Reliance General Insurance Co. Ltd](https://indiankanoon.org/doc/117704677/) | Orissa HC · 11 April, 2025 | civil | – | – | petition dismissed | 0+0 = **0** |
| 46 | [M/S. Bajaj Allianz General vs Sasmita Mohanty And Ors. .... Opposite .](https://indiankanoon.org/doc/86241635/) | Orissa HC · 9 May, 2025 | civil | – | – | see judgment | 0+0 = **0** |
| 47 | [Divisional Manager vs Saumyajit Parida & Anr. .... Opp. Party ...](https://indiankanoon.org/doc/148877787/) | Orissa HC · 11 August, 2025 | civil | – | – | petition dismissed | 0+0 = **0** |
| 48 | [Alekha Behera vs Hemanta Kumar Nayak &](https://indiankanoon.org/doc/84694145/) | Orissa HC · 13 May, 2023 | civil | Rs 294,400 | – | disposed of | 0+0 = **0** |
| 49 | [Balaram Swain vs Hemanta Kumar Nayak &](https://indiankanoon.org/doc/22984456/) | Orissa HC · 13 May, 2023 | civil | Rs 30,000 | – | disposed of | 0+0 = **0** |
| 50 | [United India Insurance Co. Ltd vs Mr.Nazeer Sab](https://indiankanoon.org/doc/21957427/) | Karnataka HC · 28 July, 2017 | civil | Rs 290,000 | – | appeal allowed (relief to accused) | 0+0 = **0** |
| 51 | [National Insurance Co. Ltd vs Mrs. Kanti Devi & Ors](https://indiankanoon.org/doc/208337/) | Supreme Court · 9 May, 2005 | civil | Rs 224,800 | – | appeal allowed (relief to accused) | 0+0 = **0** |
| 52 | [Vimla Devi . vs The National Insurance Company Limited ...](https://indiankanoon.org/doc/191449546/) | Supreme Court · 16 November, 2018 | civil | Rs 15,000 | – | appeal allowed (relief to accused) | 0+0 = **0** |
| 53 | [New India Insurance Co. Ltd. vs Smt. Rfeeka Sultan And Ors.](https://indiankanoon.org/doc/1052496/) | Madhya Pradesh HC · 26 September, 2000 | civil | Rs 1,400/month, Rs 160,000 | – | petition dismissed | 0+0 = **0** |
| 54 | [Smt. Angoori Devi & Others vs Shri Megh Raj & Others](https://indiankanoon.org/doc/601431/) | Delhi HC · 15 February, 2001 | civil | Rs 250/month, Rs 90,000 | – | disposed of | 0+0 = **0** |
| 55 | [Ganpat Singh vs State Of Rajasthan](https://indiankanoon.org/doc/666219/) | Rajasthan HC - Jaipur · 26 August, 1997 | civil | – | – | see judgment | 0+0 = **0** |
| 56 | [Rakesh Kumar vs State](https://indiankanoon.org/doc/59884535/) | Delhi District Court · 18 September, 2024 | civil | – | – | appeal dismissed (conviction upheld) | 0+0 = **0** |

### Labour and wages (57 judgments)

| # | Case | Court · date | Main charge | Facts found | Sentence | Outcome | Points |
|---|---|---|---|---|---|---|---|
| 1 | [(An Appeal Under Section 30 Of The ... vs Litu Naik @ Manoranjan Naik ](https://indiankanoon.org/doc/172179532/) | Orissa HC · 24 December, 2025 | civil | permanent disability, Rs 8,000/month, Rs 2,490,650 | – | appeal allowed (relief to accused) | 0+5 = **5** |
| 2 | [Pratap Narain Singh Deo vs Srinivas Sabata And Anr](https://indiankanoon.org/doc/1640530/) | Supreme Court · 4 December, 1975 | civil | permanent disability, Rs 9,800 | – | appeal dismissed (conviction upheld) | 0+5 = **5** |
| 3 | [Sunil Kumar Agarwal,Jaipur vs Assistant Commissioner Of Income Tax, ..](https://indiankanoon.org/doc/121674167/) | Income Tax Appellate Tribunal - Jaipur · 14 October, 2025 | civil | – | – | appeal allowed (relief to accused) | 0+0 = **0** |
| 4 | [Sunil Kumar Agarwal,Jaipur vs Assistant Commissioner Of Income Tax, ..](https://indiankanoon.org/doc/31782941/) | Income Tax Appellate Tribunal - Jaipur · 14 October, 2025 | civil | – | – | appeal allowed (relief to accused) | 0+0 = **0** |
| 5 | [Sunil Kumar Agarwal,Jaipur vs Assistant Commissioner Of Income Tax, ..](https://indiankanoon.org/doc/180228577/) | Income Tax Appellate Tribunal - Jaipur · 14 October, 2025 | civil | – | – | appeal allowed (relief to accused) | 0+0 = **0** |
| 6 | [Sunil Kumar Agarwal,Jaipur vs Acit, Cen. Cir-2, Jaipur](https://indiankanoon.org/doc/194811460/) | Income Tax Appellate Tribunal - Jaipur · 14 October, 2025 | civil | – | – | appeal allowed (relief to accused) | 0+0 = **0** |
| 7 | [Express Newspapers (Private) Ltd.,And ... vs The Union Of India And Ot](https://indiankanoon.org/doc/1157189/) | Supreme Court · 8 January, 1958 | civil | – | – | appeal allowed (relief to accused) | 0+0 = **0** |
| 8 | [The Commissioner Of Income-Tax vs Raza Textiles Ltd.](https://indiankanoon.org/doc/1811264/) | Allahabad HC · 9 May, 2005 | civil | – | – | see judgment | 0+0 = **0** |
| 9 | [General Manager, India Cements Ltd. vs Subramanian N.S.](https://indiankanoon.org/doc/1143459/) | Madras HC · 29 September, 1997 | civil | – | – | petition dismissed | 0+0 = **0** |
| 10 | [Rameshwar Lal And Anr. vs Jogendra Das](https://indiankanoon.org/doc/1554718/) | Orissa HC · 12 August, 1969 | civil | – | – | petition dismissed | 0+0 = **0** |
| 11 | [Commissioner-Cum-Secretary vs Syed Mubarak](https://indiankanoon.org/doc/189362014/) | Orissa HC · 30 January, 2026 | civil | Rs 8,881,089 | – | disposed of | 0+0 = **0** |
| 12 | [Commissioner-Cum-Secretary vs Syed Mubarak](https://indiankanoon.org/doc/182666567/) | Orissa HC · 30 January, 2026 | civil | Rs 8,881,089 | – | disposed of | 0+0 = **0** |
| 13 | [(An Appeal Under Section 30 Of The ... vs Sushil Mahakud & Ors](https://indiankanoon.org/doc/143134109/) | Orissa HC · 29 November, 2025 | civil | – | – | appeal allowed (relief to accused) | 0+0 = **0** |
| 14 | [Abdul Rashid vs Block Development Officer](https://indiankanoon.org/doc/211264/) | Jammu & Kashmir HC · 6 August, 2004 | civil | – | – | see judgment | 0+0 = **0** |
| 15 | [Sandeep Singh Jadoun vs Directorate General Of Employment](https://indiankanoon.org/doc/3802339/) | Central Information Commission · 16 November, 2018 | civil | – | – | see judgment | 0+0 = **0** |
| 16 | [Official Liquidator vs Dayananad & Ors](https://indiankanoon.org/doc/288422/) | Supreme Court · 4 November, 2008 | civil | – | – | appeal allowed (relief to accused) | 0+0 = **0** |
| 17 | [Yunus Ali Sha vs Mohamed Abdul Kalam & Ors](https://indiankanoon.org/doc/1656964/) | Supreme Court · 9 April, 1999 | civil | – | – | appeal allowed (relief to accused) | 0+0 = **0** |
| 18 | [Paradigm Geophysical Pty Ltd. vs Commissioner Of Income Tax ...](https://indiankanoon.org/doc/28894816/) | Delhi HC · 13 March, 2020 | civil | – | – | appeal allowed (relief to accused) | 0+0 = **0** |
| 19 | [(An Application Under Article 226 Of The ... vs The Presiding Officer](https://indiankanoon.org/doc/123955000/) | Orissa HC · 29 October, 2025 | civil | Rs 750/month | – | appeal allowed (relief to accused) | 0+0 = **0** |
| 20 | [M/S. Gurubani Security Pvt. Ltd vs The Oil Natural Gas Corp Ltd](https://indiankanoon.org/doc/52882188/) | Andhra Pradesh HC - Amravati · 29 July, 2026 | civil | – | – | see judgment | 0+0 = **0** |
| 21 | [M/S. Gurubani Security Pvt. Ltd vs The Oil Natural Gas Corp Ltd](https://indiankanoon.org/doc/123571134/) | Andhra Pradesh HC - Amravati · 29 July, 2026 | civil | – | – | see judgment | 0+0 = **0** |
| 22 | [M/S. Gurubani Security Pvt. Ltd vs The Oil Natural Gas Corp Ltd](https://indiankanoon.org/doc/62216068/) | Andhra Pradesh HC - Amravati · 29 July, 2026 | civil | – | – | see judgment | 0+0 = **0** |
| 23 | [Procedure Code vs State Of Odisha & Anr. .... Opposite ...](https://indiankanoon.org/doc/39051258/) | Orissa HC · 13 March, 2026 | civil | – | – | petition dismissed | 0+0 = **0** |
| 24 | [Suresh Mandal vs State Of Bihar And Ors.](https://indiankanoon.org/doc/1065386/) | Patna HC · 5 December, 2003 | civil | – | – | petition dismissed | 0+0 = **0** |
| 25 | [Mayadhar Nayak & Anr vs State Bank Of India & Ors. .... Opposite ...](https://indiankanoon.org/doc/142446642/) | Orissa HC · 20 June, 2025 | civil | Rs 16,406/month | – | disposed of | 0+0 = **0** |
| 26 | [Mayadhar Nayak & Anr vs State Bank Of India & Ors. .... Opposite ...](https://indiankanoon.org/doc/76290028/) | Orissa HC · 20 June, 2025 | civil | Rs 16,406/month | – | disposed of | 0+0 = **0** |
| 27 | [Bhagaban Gantayat vs Life Insurance Corporation Of India](https://indiankanoon.org/doc/24417303/) | Central Information Commission · 4 December, 2024 | civil | – | – | disposed of | 0+0 = **0** |
| 28 | [State Of Punjab And Ors vs Jagjit Singh And Ors](https://indiankanoon.org/doc/106416990/) | Supreme Court · 26 October, 2016 | civil | Rs 530/month | – | disposed of | 0+0 = **0** |
| 29 | [Hochtlef Gammon vs State Of Orissa & Ors](https://indiankanoon.org/doc/482653/) | Supreme Court · 4 September, 1975 | civil | – | – | see judgment | 0+0 = **0** |
| 30 | [Hindustan Steel Ltd vs The Presiding Officer, Labour Court , ...](https://indiankanoon.org/doc/1219278/) | Supreme Court · 15 September, 1976 | civil | – | – | appeal dismissed (conviction upheld) | 0+0 = **0** |
| 31 | [G.Seeralan vs The State Of Tamil Nadu](https://indiankanoon.org/doc/74045108/) | Madras HC · 9 August, 2019 | civil | – | – | petition dismissed | 0+0 = **0** |
| 32 | [B.Nagarajan vs The Principal Secretary To Government](https://indiankanoon.org/doc/135899907/) | Madras HC · 7 February, 2018 | civil | – | – | petition dismissed | 0+0 = **0** |
| 33 | [A.Glory Marry vs The Secretary To Government](https://indiankanoon.org/doc/69272921/) | Madras HC · 27 February, 2019 | civil | – | – | appeal allowed (relief to accused) | 0+0 = **0** |
| 34 | [Rehabilitation Ministry Employees ... vs Ramjas Yadav & Ors.](https://indiankanoon.org/doc/158385126/) | Delhi HC · 29 September, 2015 | civil | – | – | appeal allowed (relief to accused) | 0+0 = **0** |
| 35 | [M.Sakthivel vs The State Of Tamil Nadu Represented By](https://indiankanoon.org/doc/166722343/) | Madras HC · 1 April, 2019 | civil | – | – | petition dismissed | 0+0 = **0** |
| 36 | [S.Marimuthu vs The State Of Tamil Nadu](https://indiankanoon.org/doc/157136286/) | Madras HC · 14 March, 2019 | civil | – | – | petition dismissed | 0+0 = **0** |
| 37 | [Sulabh International Social Service ... vs Regional Labour Commissione](https://indiankanoon.org/doc/145749628/) | Delhi HC · 18 October, 2012 | civil | – | – | disposed of | 0+0 = **0** |
| 38 | [K.Logachandran vs The District Collector](https://indiankanoon.org/doc/1379951/) | Madras HC · 4 March, 2009 | civil | Rs 41,137 | – | petition allowed | 0+0 = **0** |
| 39 | [Shashikant Janardan Pimpalpure vs Development Corpn. Of Vidarbha Ltd.](https://indiankanoon.org/doc/1223030/) | Bombay HC · 20 February, 1995 | civil | – | – | appeal allowed (relief to accused) | 0+0 = **0** |
| 40 | [A Society Under Soc. Registration Act vs Geetalal Sahu And Others 69 .](https://indiankanoon.org/doc/10186089/) | Chattisgarh HC · 5 January, 2018 | civil | – | – | see judgment | 0+0 = **0** |
| 41 | [A Societ Under Societies Reg. Act vs K.L. Tiwari And Others 70 Wpc/8/2](https://indiankanoon.org/doc/109863089/) | Chattisgarh HC · 5 January, 2018 | civil | – | – | see judgment | 0+0 = **0** |
| 42 | [B.Nagarajan vs The Principal Secretary To Government](https://indiankanoon.org/doc/129471752/) | Madras HC · 7 February, 2018 | civil | – | – | petition dismissed | 0+0 = **0** |
| 43 | [V.Karuppasamy vs The State Of Tamil Nadu](https://indiankanoon.org/doc/78876323/) | Madras HC · 27 June, 2019 | civil | – | – | petition dismissed | 0+0 = **0** |
| 44 | [Chairman Of The Board Of Trustees Of The ... vs Sri Gurucharan Singh A](https://indiankanoon.org/doc/1580075/) | Andhra HC (Pre-Telangana) · 4 September, 2003 | civil | Rs 20,981,211 | – | see judgment | 0+0 = **0** |
| 45 | [State Of Punjab vs Jagjit Singh](https://indiankanoon.org/doc/64549397/) | Supreme Court - Daily Orders · 26 October, 2016 | civil | Rs 530/month | – | disposed of | 0+0 = **0** |
| 46 | [State Of Orissa Represented Through The ... vs Durga Charan Routray](https://indiankanoon.org/doc/108702334/) | Orissa HC · 18 June, 2014 | civil | – | – | see judgment | 0+0 = **0** |
| 47 | [Ahmedabad Jupiter Textile Mills vs Mamlatdar And 2 Ors.](https://indiankanoon.org/doc/491998/) | Gujarat HC · 29 January, 2008 | civil | – | – | petition dismissed | 0+0 = **0** |
| 48 | [Gangadhar Pradhan vs State Of Odisha & Others .... Opposite ...](https://indiankanoon.org/doc/31497224/) | Orissa HC · 17 December, 2024 | civil | – | – | see judgment | 0+0 = **0** |
| 49 | [Gangadhar Pradhan vs State Of Odisha & Others .... Opposite ...](https://indiankanoon.org/doc/55922197/) | Orissa HC · 17 December, 2024 | civil | – | – | see judgment | 0+0 = **0** |
| 50 | [Rayalseema Concrete Sleepers Pltd vs Authority Under Minimum Wages ...](https://indiankanoon.org/doc/139459548/) | Chattisgarh HC · 2 January, 2018 | civil | Rs 62,447 | – | petition allowed | 0+0 = **0** |
| 51 | [South Eastern Coalfields Ltd, ... vs Dy.. C.I.T.-1(1), Bilaspur(Cg)](https://indiankanoon.org/doc/171586727/) | Income Tax Appellate Tribunal - Raipur · 30 October, 2023 | civil | – | – | see judgment | 0+0 = **0** |
| 52 | [The South Eastern Coal Fields Ltd., ... vs The Dy. Commissioner Of Inc](https://indiankanoon.org/doc/183865546/) | Income Tax Appellate Tribunal - Raipur · 30 October, 2023 | civil | – | – | see judgment | 0+0 = **0** |
| 53 | [Dy. C.I.T.2(1), Bilaspur(Cg) vs M/S Secl, Bilaspur(Cg)](https://indiankanoon.org/doc/194935015/) | Income Tax Appellate Tribunal - Raipur · 30 October, 2023 | civil | – | – | see judgment | 0+0 = **0** |
| 54 | [The Deputy Commissioner Of Income ... vs The South Eastern Coal Fields](https://indiankanoon.org/doc/71736163/) | Income Tax Appellate Tribunal - Raipur · 30 October, 2023 | civil | – | – | see judgment | 0+0 = **0** |
| 55 | [The S0Uth Eastern Coal Fields Ltd., ... vs The Dy. Commissioner Of Inc](https://indiankanoon.org/doc/174642730/) | Income Tax Appellate Tribunal - Raipur · 30 October, 2023 | civil | – | – | see judgment | 0+0 = **0** |
| 56 | [The Deputy Commissioner Of Income ... vs The South Eastern Coal Fields](https://indiankanoon.org/doc/125768378/) | Income Tax Appellate Tribunal - Raipur · 30 October, 2023 | civil | – | – | see judgment | 0+0 = **0** |
| 57 | [The South Eastern Coal Fields Ltd., ... vs The Dy. Commissioner Of Inc](https://indiankanoon.org/doc/101302424/) | Income Tax Appellate Tribunal - Raipur · 30 October, 2023 | civil | – | – | see judgment | 0+0 = **0** |

### Cheque bounce (NI Act 138) (58 judgments)

| # | Case | Court · date | Main charge | Facts found | Sentence | Outcome | Points |
|---|---|---|---|---|---|---|---|
| 1 | [Shayara Bano vs Union Of India And Ors. Ministry Of Women ...](https://indiankanoon.org/doc/115701246/) | Supreme Court · 22 August, 2017 | Rape (IPC 376) | – | 7 yrs | appeal allowed (relief to accused) | 20+0 = **20** |
| 2 | [Moosa vs Sub Inspector Of Police](https://indiankanoon.org/doc/1958014/) | Kerala HC · 23 December, 2005 | Murder (IPC 302) | – | – | see judgment | 20+0 = **20** |
| 3 | [Sri. Sujit Biswas vs State Of Assam](https://indiankanoon.org/doc/168007417/) | Supreme Court · 28 May, 2013 | Rape (IPC 376) | – | – | appeal allowed (relief to accused) | 20+0 = **20** |
| 4 | [Tofan Singh vs The State Of Tamil Nadu](https://indiankanoon.org/doc/143202244/) | Supreme Court · 29 October, 2020 | NDPS commercial qty | – | – | see judgment | 15+0 = **15** |
| 5 | [Susanta Kumar Sahoo vs Pratap Kumar Sahoo .... Opposite Party ...](https://indiankanoon.org/doc/149853108/) | Orissa HC · 17 December, 2024 | Cheque bounce (NI 138) | Rs 1,800,000 | – | disposed of | 4+0 = **4** |
| 6 | [Susanta Kumar Sahoo vs Pratap Kumar Sahoo .... Opposite Party ...](https://indiankanoon.org/doc/150176903/) | Orissa HC · 17 December, 2024 | Cheque bounce (NI 138) | Rs 1,800,000 | – | disposed of | 4+0 = **4** |
| 7 | [Panchanan Sahoo vs Antaryami Patra .... Opposite Party (S)](https://indiankanoon.org/doc/187474902/) | Orissa HC · 22 November, 2024 | Cheque bounce (NI 138) | Rs 2,000,000 | – | appeal allowed (relief to accused) | 4+0 = **4** |
| 8 | [Bhupesh Ranjan Mohanty vs Naresh Chandra Nayak & Anr. .... ...](https://indiankanoon.org/doc/184032179/) | Orissa HC · 29 October, 2024 | Cheque bounce (NI 138) | – | – | petition dismissed | 4+0 = **4** |
| 9 | [Gopalakrishnan vs State Of Kerala](https://indiankanoon.org/doc/114982069/) | Kerala HC · 22 July, 2011 | Cheque bounce (NI 138) | – | 1 yrs | appeal allowed (relief to accused) | 4+0 = **4** |
| 10 | [(An Application U/S. 442 Read With Sec . ... vs Rupanjali Sahu .... Op](https://indiankanoon.org/doc/180454379/) | Orissa HC · 7 May, 2025 | Cheque bounce (NI 138) | – | – | petition dismissed | 4+0 = **4** |
| 11 | [R.Sathish Saravanan vs Pon Pure Chem (P) Limited](https://indiankanoon.org/doc/15907704/) | Madras HC · 28 August, 2015 | Cheque bounce (NI 138) | – | – | petition dismissed | 4+0 = **4** |
| 12 | [Satrughan Patra vs Baikuntha Nath Mohapatra ...... Opp. ...](https://indiankanoon.org/doc/433113/) | Orissa HC · 4 January, 2011 | Cheque bounce (NI 138) | Rs 23,000 | – | appeal allowed (relief to accused) | 4+0 = **4** |
| 13 | [Iqbal Hussain Laskar vs Ayaz Uddin Hazari And Anr](https://indiankanoon.org/doc/152948839/) | Gauhati HC · 28 February, 2024 | Cheque bounce (NI 138) | Rs 200,000 | – | appeal allowed (relief to accused) | 4+0 = **4** |
| 14 | [Chandra Sekhar Kumar vs Baishnab Charan Jena & Another](https://indiankanoon.org/doc/118304029/) | Orissa HC · 30 June, 2026 | Cheque bounce (NI 138) | Rs 300,000 | 2 yrs | appeal allowed (relief to accused) | 4+0 = **4** |
| 15 | [Rabindra Nath Mohanty vs Manas Patra](https://indiankanoon.org/doc/195808446/) | Orissa HC · 7 July, 2026 | Cheque bounce (NI 138) | – | – | see judgment | 4+0 = **4** |
| 16 | [Bhadrakali Foods Pvt. Ltd vs Astasambhu Traders](https://indiankanoon.org/doc/194782710/) | Orissa HC · 23 April, 2024 | Cheque bounce (NI 138) | – | – | disposed of | 4+0 = **4** |
| 17 | [Potnuru Keswav Rao @ vs Goruda Dhwaja Choudhury](https://indiankanoon.org/doc/17826188/) | Orissa HC · 29 October, 2026 | Cheque bounce (NI 138) | Rs 1,200,000 | 1 yrs | see judgment | 4+0 = **4** |
| 18 | [Hrusikesh Behera vs State Of Orissa & Another ......... ...](https://indiankanoon.org/doc/119544502/) | Orissa HC · 4 January, 2024 | Cheque bounce (NI 138) | – | 1 yrs | see judgment | 4+0 = **4** |
| 19 | [Charulata Satpathy vs Pratap Kumar Kar .... Opposite Party(S)](https://indiankanoon.org/doc/129647997/) | Orissa HC · 16 November, 2023 | Cheque bounce (NI 138) | – | – | appeal allowed (relief to accused) | 4+0 = **4** |
| 20 | [Rupendra Mishra vs State Of Orissa](https://indiankanoon.org/doc/157267443/) | Orissa HC · 20 November, 2026 | Cheque bounce (NI 138) | Rs 30,000 | – | appeal allowed (relief to accused) | 4+0 = **4** |
| 21 | [Samir Kumar Muduli vs Bhabagrahi Sahoo ... Opposite Party](https://indiankanoon.org/doc/117127861/) | Orissa HC · 18 February, 2026 | Cheque bounce (NI 138) | – | – | bail granted | 4+0 = **4** |
| 22 | [Sridhar Sahoo vs State Of Odisha & .... Opp. Parties](https://indiankanoon.org/doc/180081331/) | Orissa HC · 2 September, 2024 | Cheque bounce (NI 138) | – | – | appeal allowed (relief to accused) | 4+0 = **4** |
| 23 | [Birendra Nath Rana vs Prasanta Lenka](https://indiankanoon.org/doc/51000133/) | Supreme Court - Daily Orders · 6 September, 2021 | Cheque bounce (NI 138) | Rs 600,000 | – | appeal allowed (relief to accused) | 4+0 = **4** |
| 24 | [Sayed Noorul Hoda vs Harekrushna Panda](https://indiankanoon.org/doc/75361562/) | Supreme Court - Daily Orders · 25 October, 2021 | Cheque bounce (NI 138) | – | – | petition dismissed | 4+0 = **4** |
| 25 | [Dipti Ranjan Mohapatra vs Mayadhar Nayak](https://indiankanoon.org/doc/48482707/) | Supreme Court - Daily Orders · 19 June, 2020 | Cheque bounce (NI 138) | – | – | appeal dismissed (conviction upheld) | 4+0 = **4** |
| 26 | [Basant Kumar Sahoo vs Hitesh Chandra Sahoo .... Opp. Party](https://indiankanoon.org/doc/133294153/) | Orissa HC · 30 July, 2024 | Cheque bounce (NI 138) | – | – | disposed of | 4+0 = **4** |
| 27 | [Smt. Suprava Sabat vs Ramakrishna Nayak .... Opposite Party](https://indiankanoon.org/doc/47936729/) | Orissa HC · 29 November, 2021 | Cheque bounce (NI 138) | Rs 1,225,000 | – | appeal dismissed (conviction upheld) | 4+0 = **4** |
| 28 | [Damodar S.Prabhu vs Sayed Babalal H](https://indiankanoon.org/doc/1594211/) | Supreme Court · 3 May, 2010 | Cheque bounce (NI 138) | – | – | disposed of | 4+0 = **4** |
| 29 | [Bir Singh vs Mukesh Kumar](https://indiankanoon.org/doc/157736723/) | Supreme Court · 6 February, 2019 | Cheque bounce (NI 138) | – | 1 yrs | appeal allowed (relief to accused) | 4+0 = **4** |
| 30 | [M/S Kumar Exports vs M/S Sharma Carpets](https://indiankanoon.org/doc/363129/) | Supreme Court · 16 December, 2008 | Cheque bounce (NI 138) | – | – | appeal allowed (relief to accused) | 4+0 = **4** |
| 31 | [K. Bhaskaran vs Sankaran Vaidhyan Balan And Anr](https://indiankanoon.org/doc/529907/) | Supreme Court · 29 September, 1999 | Cheque bounce (NI 138) | – | – | appeal allowed (relief to accused) | 4+0 = **4** |
| 32 | [M/S Meters And Instruments Private ... vs Kanchan Mehta](https://indiankanoon.org/doc/160848531/) | Supreme Court · 5 October, 2017 | Cheque bounce (NI 138) | – | – | disposed of | 4+0 = **4** |
| 33 | [Kishan Rao vs Shankargouda](https://indiankanoon.org/doc/161033545/) | Supreme Court · 2 July, 2018 | Cheque bounce (NI 138) | – | – | appeal allowed (relief to accused) | 4+0 = **4** |
| 34 | [Nara Chandra Babu Naidu vs State Of Andhra Pradesh](https://indiankanoon.org/doc/160184257/) | Andhra Pradesh HC - Amravati · 15 July, 2026 | Cheque bounce (NI 138) | – | – | see judgment | 4+0 = **4** |
| 35 | [Nara Chandra Babu Naidu vs State Of Andhra Pradesh](https://indiankanoon.org/doc/60494906/) | Andhra Pradesh HC - Amravati · 15 July, 2026 | Cheque bounce (NI 138) | – | – | see judgment | 4+0 = **4** |
| 36 | [Niraj Devnarayan Shukla & 2 vs State Of ...](https://indiankanoon.org/doc/42135575/) | Gujarat HC · 12 March, 2015 | Cruelty (IPC 498A) | – | – | see judgment | 4+0 = **4** |
| 37 | [Mr. Sushil Kumar Churiwala vs Mr. Akshay Bansal](https://indiankanoon.org/doc/109809868/) | Karnataka HC · 10 December, 2024 | Cheque bounce (NI 138) | custody 1 yrs, Rs 2,200,000 | – | appeal allowed (relief to accused) | 4+0 = **4** |
| 38 | [R. Vijayan vs Baby & Anr](https://indiankanoon.org/doc/635335/) | Supreme Court · 11 October, 2011 | Cheque bounce (NI 138) | Rs 20,000 | – | appeal dismissed (conviction upheld) | 4+0 = **4** |
| 39 | [M/S Gimpex Private Limited vs Manoj Goel](https://indiankanoon.org/doc/166729948/) | Supreme Court · 8 October, 2021 | Cheque bounce (NI 138) | – | – | appeal allowed (relief to accused) | 4+0 = **4** |
| 40 | [12 In The Judgment Reported As Sanjay ... vs . Kanishka](https://indiankanoon.org/doc/69060085/) | Delhi District Court · 23 July, 2013 | Cheque bounce (NI 138) | – | 1 yrs | see judgment | 4+0 = **4** |
| 41 | [Bharat Mittal vs State Of Rajasthan](https://indiankanoon.org/doc/192458323/) | Supreme Court · 18 December, 2025 | Cheque bounce (NI 138) | – | – | see judgment | 4+0 = **4** |
| 42 | [Sumit Kumar Bindal And Anr vs M/S Chottu Ram Sumer Singh](https://indiankanoon.org/doc/149754101/) | Punjab-Haryana HC · 29 May, 2026 | Cheque bounce (NI 138) | Rs 4,000,000 | 1 yrs | disposed of | 4+0 = **4** |
| 43 | [Lotus Refineries Pvt Ltd Through ... vs State Of Maharashtra And Anr](https://indiankanoon.org/doc/149239691/) | Bombay HC · 18 August, 2026 | Cheque bounce (NI 138) | – | – | see judgment | 4+0 = **4** |
| 44 | [Reserved On: 08.01.2026 vs Nazeer Mohd](https://indiankanoon.org/doc/31882576/) | Himachal Pradesh HC · 25 February, 2026 | Cheque bounce (NI 138) | – | 1 yrs | appeal allowed (relief to accused) | 4+0 = **4** |
| 45 | [Jagmohan Garg vs National Spot Exchange Limited And Anr](https://indiankanoon.org/doc/31985097/) | Bombay HC · 18 August, 2026 | Cheque bounce (NI 138) | – | – | see judgment | 4+0 = **4** |
| 46 | [Jagmohan Garg vs National Spot Exchange Limited And Anr](https://indiankanoon.org/doc/105424534/) | Bombay HC · 18 August, 2026 | Cheque bounce (NI 138) | – | – | see judgment | 4+0 = **4** |
| 47 | [Jai Shankar Shrivastava vs National Spot Exchange Ltd And Anr](https://indiankanoon.org/doc/161090386/) | Bombay HC · 18 August, 2026 | Cheque bounce (NI 138) | – | – | see judgment | 4+0 = **4** |
| 48 | [Jagmohan Garg vs National Spot Exchange Ltd And Anr](https://indiankanoon.org/doc/134748018/) | Bombay HC · 18 August, 2026 | Cheque bounce (NI 138) | – | – | see judgment | 4+0 = **4** |
| 49 | [Jai Shankar Shrivastava vs National Spot Exchange Ltd. And Anr](https://indiankanoon.org/doc/59493316/) | Bombay HC · 18 August, 2026 | Cheque bounce (NI 138) | – | – | see judgment | 4+0 = **4** |
| 50 | [Jagmohan Garg vs National Spot Exchange Limited And Anr](https://indiankanoon.org/doc/16425525/) | Bombay HC · 18 August, 2026 | Cheque bounce (NI 138) | – | – | see judgment | 4+0 = **4** |
| 51 | [Jagmohan Garg vs National Spot Exchange Limited](https://indiankanoon.org/doc/109271651/) | Bombay HC · 18 August, 2026 | Cheque bounce (NI 138) | – | – | see judgment | 4+0 = **4** |
| 52 | [Jai Shankar Shrivastav vs National Spot Exchange Limited](https://indiankanoon.org/doc/190161315/) | Bombay HC · 18 August, 2026 | Cheque bounce (NI 138) | – | – | see judgment | 4+0 = **4** |
| 53 | [Sivasuriyan vs Thangavelu](https://indiankanoon.org/doc/1942864/) | Supreme Court · 8 March, 2002 | civil | – | – | appeal allowed (relief to accused) | 0+0 = **0** |
| 54 | [Debasish Das vs Harachand Giri .... Opposite Party](https://indiankanoon.org/doc/64136348/) | Orissa HC · 27 January, 2026 | civil | – | – | appeal allowed (relief to accused) | 0+0 = **0** |
| 55 | [Jubaraj Mahala vs State Of Odisha & Another ......... ...](https://indiankanoon.org/doc/159287366/) | Orissa HC · 1 February, 2024 | civil | – | – | see judgment | 0+0 = **0** |
| 56 | [Bhimsen Panigrahi vs State Of Orissa ..... Opposite Parties](https://indiankanoon.org/doc/9034904/) | Orissa HC · 28 February, 2024 | civil | – | – | petition dismissed | 0+0 = **0** |
| 57 | [Anjan Kumar Mohapatra vs Sarbeswar Parida .... Opposite Party](https://indiankanoon.org/doc/74022970/) | Orissa HC · 10 February, 2026 | civil | – | – | appeal allowed (relief to accused) | 0+0 = **0** |
| 58 | [Smt.Sumithra Nagaraj vs R.Nagaraja Babu](https://indiankanoon.org/doc/125679803/) | Bangalore District Court · 24 June, 2015 | civil | – | – | appeal allowed (relief to accused) | 0+0 = **0** |

### Land and property (58 judgments)

| # | Case | Court · date | Main charge | Facts found | Sentence | Outcome | Points |
|---|---|---|---|---|---|---|---|
| 1 | [Justice K.S.Puttaswamy(Retd) vs Union Of India](https://indiankanoon.org/doc/127517806/) | Supreme Court · 26 September, 2018 | Murder (IPC 302) | tribal land, victim 18 yrs | – | appeal allowed (relief to accused) | 20+5 = **25** |
| 2 | [State Of Tamil Nadu vs State Of Kerala & Anr](https://indiankanoon.org/doc/41744252/) | Supreme Court · 7 May, 2014 | Cheating (IPC 420) | tribal land | – | see judgment | 8+5 = **13** |
| 3 | [Police Regulations, Bengal , 1943](https://indiankanoon.org/doc/130575686/) | Bengal Presidency - Act ·  | Theft (IPC 379) | tribal land, Rs 750/month | – | see judgment | 4+5 = **9** |
| 4 | [The Code Of Civil Procedure,1908](https://indiankanoon.org/doc/178223340/) | Law Commission Report ·  | civil | tribal land | – | see judgment | 0+5 = **5** |
| 5 | [Income Tax Act 1922](https://indiankanoon.org/doc/92640898/) | Law Commission Report ·  | civil | tribal land | – | see judgment | 0+5 = **5** |
| 6 | [Samatha vs State Of Andhra Pradesh And Ors](https://indiankanoon.org/doc/1969682/) | Supreme Court · 11 July, 1997 | civil | tribal land | – | appeal dismissed (conviction upheld) | 0+5 = **5** |
| 7 | [In Re Article 370 Of The Constitution vs Appeared On Behalf Of The](https://indiankanoon.org/doc/77326406/) | Supreme Court · 11 December, 2023 | civil | tribal land | – | see judgment | 0+5 = **5** |
| 8 | [Constitution of India](https://indiankanoon.org/doc/237570/) | Constitution and Amendments ·  | civil | tribal land, victim 14 yrs | death | see judgment | 0+5 = **5** |
| 9 | [Kesavananda Bharati Sripadagalvaru ... vs State Of Kerala And Anr](https://indiankanoon.org/doc/257876/) | Supreme Court · 24 April, 1973 | civil | tribal land | – | see judgment | 0+5 = **5** |
| 10 | [Rameshwar Prasad & Ors vs Union Of India & Anr](https://indiankanoon.org/doc/79280249/) | Supreme Court · 24 January, 2006 | civil | tribal land | – | see judgment | 0+5 = **5** |
| 11 | [S.P. Mittal Etc. Etc vs Union Of India And Others](https://indiankanoon.org/doc/312939/) | Supreme Court · 8 November, 1982 | civil | tribal land | – | see judgment | 0+5 = **5** |
| 12 | [Madhu Kishwar & Ors. Etc vs State Of Bihar & Ors](https://indiankanoon.org/doc/450953/) | Supreme Court · 17 April, 1996 | civil | tribal land | – | see judgment | 0+5 = **5** |
| 13 | [The State Of Karnataka By Its Chief ... vs State Of Tamil Nadu By Its ](https://indiankanoon.org/doc/53558237/) | Supreme Court · 16 February, 2018 | civil | tribal land | – | disposed of | 0+5 = **5** |
| 14 | [Jay Engineering Works Ltd. And Ors. vs State Of West Bengal And Ors.](https://indiankanoon.org/doc/140181/) | Calcutta HC · 29 September, 1967 | civil | tribal land | – | see judgment | 0+5 = **5** |
| 15 | [Planters Forum vs State Of Kerala](https://indiankanoon.org/doc/166209050/) | Kerala HC · 24 June, 2006 | civil | tribal land | – | see judgment | 0+5 = **5** |
| 16 | [L.I.C. Of India vs Sushil](https://indiankanoon.org/doc/563197/) | Supreme Court · 23 January, 2006 | civil | tribal land | – | see judgment | 0+5 = **5** |
| 17 | [Prem Shameer vs The State Of Kerala](https://indiankanoon.org/doc/1147610/) | Kerala HC · 1 November, 2010 | civil | tribal land | – | petition dismissed | 0+5 = **5** |
| 18 | [V.D.S.R.Re.Rolling Mill vs The Special Commissioner And ...](https://indiankanoon.org/doc/35477398/) | Madras HC · 10 July, 2012 | civil | tribal land | – | see judgment | 0+5 = **5** |
| 19 | [The State Of Madhya Pradesh vs Babu](https://indiankanoon.org/doc/42952167/) | Madhya Pradesh HC · 28 February, 2017 | civil | tribal land | – | petition dismissed | 0+5 = **5** |
| 20 | [The State Of Madhya Pradesh vs Divasibai](https://indiankanoon.org/doc/122196383/) | Madhya Pradesh HC · 10 January, 2017 | civil | tribal land | – | see judgment | 0+5 = **5** |
| 21 | [Thyssen Krupp Industries India Private ... vs Suresh Maruti Chougule](https://indiankanoon.org/doc/71591164/) | Bombay HC · 1 March, 2018 | civil | tribal land | – | disposed of | 0+5 = **5** |
| 22 | [Naveen Chandra Pant And Another vs State Of Uttarakhand And Others](https://indiankanoon.org/doc/125627600/) | Uttarakhand HC · 28 March, 2017 | civil | tribal land | – | disposed of | 0+5 = **5** |
| 23 | [Whether Idols And Objects Of Worship ... vs State](https://indiankanoon.org/doc/1179556/) | Allahabad HC ·  | civil | tribal land | – | see judgment | 0+5 = **5** |
| 24 | [Mahanth Sukhdeo Das And Anr. vs Kashi Prasad Tiwari And Ors.](https://indiankanoon.org/doc/1701132/) | Patna HC · 4 July, 1958 | civil | – | – | see judgment | 0+0 = **0** |
| 25 | [Act vs Vivekananda Virupaksha](https://indiankanoon.org/doc/106163836/) | Andhra Pradesh HC - Amravati · 5 May, 2026 | civil | – | – | see judgment | 0+0 = **0** |
| 26 | [Act vs Vivekananda Virupaksha](https://indiankanoon.org/doc/12779884/) | Andhra Pradesh HC - Amravati · 5 May, 2026 | civil | – | – | see judgment | 0+0 = **0** |
| 27 | [Act vs Vivekananda Virupaksha](https://indiankanoon.org/doc/40993618/) | Andhra Pradesh HC - Amravati · 5 May, 2026 | civil | – | – | see judgment | 0+0 = **0** |
| 28 | [Act vs Vivekananda Virupaksha](https://indiankanoon.org/doc/72276421/) | Andhra Pradesh HC - Amravati · 5 May, 2026 | civil | – | – | see judgment | 0+0 = **0** |
| 29 | [Bhagaban Sunari vs Gopal Gouda (Dead) Issueless](https://indiankanoon.org/doc/183545319/) | Orissa HC · 30 October, 2026 | civil | – | – | appeal allowed (relief to accused) | 0+0 = **0** |
| 30 | [The Limitation Act, 1963](https://indiankanoon.org/doc/132971443/) | Law Commission Report ·  | civil | – | – | appeal allowed (relief to accused) | 0+0 = **0** |
| 31 | [M Siddiq (D) Thr Lrs vs Mahant Suresh Das & Ors](https://indiankanoon.org/doc/107745042/) | Supreme Court · 9 November, 2019 | civil | custody 0.17 yrs | – | see judgment | 0+0 = **0** |
| 32 | [Bomi Munchershaw Mistry vs Kesharwani Co-Operative Housing ...](https://indiankanoon.org/doc/1484521/) | Bombay HC · 3 December, 1992 | civil | – | – | see judgment | 0+0 = **0** |
| 33 | [Rajendra Singh vs . Zahoor Ahmad And Others](https://indiankanoon.org/doc/1162149/) | Allahabad HC · 1 April, 1950 | civil | – | – | see judgment | 0+0 = **0** |
| 34 | [Kumarika Subarna Rekha Mani Devi And ... vs Ramakrishna Deo And Ors.](https://indiankanoon.org/doc/12627/) | Andhra HC (Pre-Telangana) · 1 December, 1966 | civil | – | – | see judgment | 0+0 = **0** |
| 35 | [Alekha Mantri vs Jagabandhu Mantri And Ors.](https://indiankanoon.org/doc/1025257/) | Orissa HC · 1 April, 1970 | civil | – | – | see judgment | 0+0 = **0** |
| 36 | [The Indian Hotels Company Ltd vs New Delhi Municipal Council](https://indiankanoon.org/doc/158000957/) | Delhi HC · 5 September, 2016 | civil | – | – | see judgment | 0+0 = **0** |
| 37 | [Smt. Ambalika Padhi And Another vs Sh. Radhakrishna Padhi And Others,](https://indiankanoon.org/doc/1148783/) | Supreme Court · 6 December, 1991 | civil | – | – | appeal allowed (relief to accused) | 0+0 = **0** |
| 38 | [Smt. Sova Ray & Anr vs Gostha Gopal Dey & Ors](https://indiankanoon.org/doc/1891499/) | Supreme Court · 18 March, 1988 | civil | – | – | appeal allowed (relief to accused) | 0+0 = **0** |
| 39 | [Babaji Charan Sahu vs Netrananda Sahu And Ors.](https://indiankanoon.org/doc/273228/) | Orissa HC · 17 August, 1978 | civil | – | – | appeal allowed (relief to accused) | 0+0 = **0** |
| 40 | [Gondrala Sithamahalakshmi And Anr. vs Pulipati Rajarao And Ors.](https://indiankanoon.org/doc/1262270/) | Andhra HC (Pre-Telangana) · 17 April, 2002 | civil | – | – | appeal allowed (relief to accused) | 0+0 = **0** |
| 41 | [Bimla Devi And Ors. vs Radhyshaym Patwa @ Radhiya Patwa And ...](https://indiankanoon.org/doc/1643957/) | Patna HC · 13 April, 2006 | civil | – | – | appeal allowed (relief to accused) | 0+0 = **0** |
| 42 | [Parbati Devi vs Purna Patra & Ors](https://indiankanoon.org/doc/84559/) | Supreme Court · 11 December, 1996 | civil | – | – | appeal allowed (relief to accused) | 0+0 = **0** |
| 43 | [Kusam Satyanarayana Reddy And Ors. vs Kusam Sambrajyamma (Died) By Lrs](https://indiankanoon.org/doc/604581/) | Andhra HC (Pre-Telangana) · 23 January, 2004 | civil | – | – | see judgment | 0+0 = **0** |
| 44 | [Controller Of Estate Duty vs Rakesh Kumar Gupta](https://indiankanoon.org/doc/120252/) | Allahabad HC · 20 July, 1989 | civil | – | – | see judgment | 0+0 = **0** |
| 45 | [Bharat Machindra Parekar And Anr. vs Anjanabai W/O Babarao Thaware And](https://indiankanoon.org/doc/90015/) | Bombay HC · 3 July, 2007 | civil | – | – | see judgment | 0+0 = **0** |
| 46 | [Krushna Chandra Panigrahi vs Bhagirathi Sahu And Another](https://indiankanoon.org/doc/85127581/) | Orissa HC · 1 November, 2017 | civil | – | – | appeal dismissed (conviction upheld) | 0+0 = **0** |
| 47 | [Ratan Garai vs Hiralal Ram Dead After Him, His L.Rs. ...](https://indiankanoon.org/doc/145067282/) | Orissa HC · 29 October, 2014 | civil | – | – | appeal allowed (relief to accused) | 0+0 = **0** |
| 48 | [M/S Vatika One India Next Private ... vs Indiabulls Commercial Credit ](https://indiankanoon.org/doc/125046540/) | Delhi HC · 19 December, 2022 | civil | – | – | see judgment | 0+0 = **0** |
| 49 | [Roshan Lal vs Pritam Singh & Others](https://indiankanoon.org/doc/168598921/) | Himachal Pradesh HC · 14 October, 2015 | civil | – | – | see judgment | 0+0 = **0** |
| 50 | [Maharaj Singh vs State Of Uttar Pradesh & Others](https://indiankanoon.org/doc/744830/) | Supreme Court · 2 November, 1976 | civil | – | – | see judgment | 0+0 = **0** |
| 51 | [Bihar Financial Rules, 1950](https://indiankanoon.org/doc/195338148/) | State of Bihar - Act ·  | civil | Rs 2,000/month | – | see judgment | 0+0 = **0** |
| 52 | [Chandra Bhan And Parashu Ram, Both Sons ... vs Deputy Director Of Cons](https://indiankanoon.org/doc/1579089/) | Allahabad HC · 13 December, 2005 | civil | – | – | appeal allowed (relief to accused) | 0+0 = **0** |
| 53 | [Varghese vs Jose Mathew @ Roy](https://indiankanoon.org/doc/69397945/) | Kerala HC · 17 June, 2014 | civil | – | – | appeal allowed (relief to accused) | 0+0 = **0** |
| 54 | [Dwara Satyanarayana vs Malladi Bhanumathi And 6 Others](https://indiankanoon.org/doc/24575781/) | Andhra HC (Pre-Telangana) · 17 February, 2016 | civil | – | – | appeal allowed (relief to accused) | 0+0 = **0** |
| 55 | [Chand Singh vs Ranjit Singh @ Jagroop Singh & Another](https://indiankanoon.org/doc/1997799/) | Punjab-Haryana HC · 21 July, 2009 | civil | – | – | appeal allowed (relief to accused) | 0+0 = **0** |
| 56 | [Reserved On: 02.12.2025 vs Tirath Raj & Another](https://indiankanoon.org/doc/11839489/) | Himachal Pradesh HC · 29 December, 2025 | civil | – | – | appeal allowed (relief to accused) | 0+0 = **0** |
| 57 | [Reserved On: 9.12.2025 vs Of](https://indiankanoon.org/doc/99568885/) | Himachal Pradesh HC · 1 January, 2026 | civil | – | – | appeal allowed (relief to accused) | 0+0 = **0** |
| 58 | [Sri Yallappa S/O Ramappa Mallad vs Smt Laxmibai](https://indiankanoon.org/doc/133268809/) | Karnataka HC · 1 July, 2025 | civil | – | – | appeal dismissed (conviction upheld) | 0+0 = **0** |

---
Source: [Indian Kanoon](https://indiankanoon.org). Indian court judgments are public documents; we store only the link and the facts above.
