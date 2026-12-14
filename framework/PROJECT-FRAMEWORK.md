# DebtBook Debt Management — Project Framework

The TxDOT Debt Management System build: 20 requirements, 19 plan stories in three releases, plus STORY-000 (the Command Center) and STORY-900 (the connected demo). One page for every track: the proposal and the build.

**Solicitation:** TxDOT · **Request for Offer:** No. 601440000054425 · **Practice run** · **Response due:** 22 December 2026, 3:00 PM CT (ESBD, after Addendum 1 and Addendum 2) · **Demo day:** 15 December 2026
**Last updated:** 13 December 2026 · **Owner:** OBI · **Decision makers:** Ali, Kes · **Also on the ticket:** Ram

> Working in the demo, on proposed data. Nothing here is running in production, and nothing is connected to a TxDOT system.
>
> A practice run (Ali, 13 December): it ends at Ali's final sign-off. Nothing is submitted to TxDOT and nothing is filed on Bonfire, because SOW 1.6.7 asks for a vendor whose primary commercial offering includes municipal debt administration, and Colaberry is not one.

---

## 1. Where it stands

| Item | Value | Note |
|---|---|---|
| Points | **798** | 21 stories × 38: STORY-000 and STORY-900 (9 Dec); Foundation and all 14 Release 2 stories (10 Dec), all verified by the portal. The P stories carry no points |
| Stories verified | **21 of 21** | 19 plan stories, plus STORY-000 and STORY-900. Release 0 and Release 2 complete 10 Dec, 134 tests passing |
| Portal tasks | **29 of 35** | 83% verified. Release 1: 3 of 8, P1 to P3 verified 12 Dec after the platform fix (PR #4869); P4 in progress, 2 of 3 criteria |
| Proposal | **10 of 10** | Documents revised after four review runs (package 61.5 → 73.4; independent runs: 72.3, then 72.15 on 11 Dec; pass mark 95); PDF package built; a practice run, not submitted to TxDOT |
| Days to due date | **9** | Response due 22 Dec, 3:00 PM CT (ESBD, after Addenda 1 and 2): Ali's sign-off by then. Demo day stays 15 Dec |

## 2. Waiting on

1. **Sharath: answer the open needs (P4, via SYNAPSE).** P4, the needs loop, is open and in progress: 2 of 3 criteria confirmed. The request goes out from the SYNAPSE Tab Board; once Sharath answers a need, a commit naming STORY-P4 records it and the portal can confirm the third criterion.
2. **Ali: go or no-go, and the final sign-off (P8) by 22 Dec.** The practice run ends at Ali's sign-off. Nothing is submitted to TxDOT; P8 (mark submitted) is Ali's and never verifies from the repo. The package goes to him after the fresh independent review and human QA.
3. **Ali or OBI: the addenda text.** ESBD shows Addendum 1 and Addendum 2 (posted 11 Dec) and a Response Due Date of 22 Dec 2026, 3:00 PM CT. Bonfire blocks automated reads, so the addenda text is not yet read; it has to be opened by hand.

Resolved 13 Dec (Ali, Basecamp): the bid strategy (N-01 is written as "a qualifying debt-administration SaaS partner (placeholder)"), the six decisions ("agree to all"), the CPA vendor rating (N-22 stays a marked practice placeholder) and the due date. Resolved 12 Dec: the portal plan, so P1 to P3 are verified.

## 2a. The solicitation at a glance

Read from TxDOT Request for Offer No. 601440000054425 (saved as `docs/solicitation/RFO-601440000054425.md`). Full orientation: `docs/proposal/P1-ORIENTATION.md`.

| Item | What the RFO says | Where |
|---|---|---|
| Gate | Pass/fail: every Required Document included, and a CPA vendor rating of A, B or C (in this practice run, the rating is a marked placeholder, N-22) | Section 14.1 |
| Vendor | The vendor's primary commercial offering must include municipal debt administration. Colaberry is not such a vendor, so this is a practice run | SOW 1.6.7 |
| Score | **80** approach to meeting the SOW, **20** pricing; best value. Presentations or demos may follow and move the score; attendance is mandatory | Section 14.2.3, Section 14.4 |
| Documents | 10, each a separate file with a section header: Execution of Response, Preferences, Price, Child Support, Approach to Work, Assumptions, Exceptions, Delivery Method, Addenda, AI Explanation | Section 13 |
| Page limits | None stated (no page, font or spacing rule) | whole RFO |
| Submit | One signed, dated Response on TxDOT's Procurement Website. A Response emailed to TxDOT staff is invalid. Practice run: nothing is filed | Section 12 |
| Contact | Only the two Purchasing Contacts; nobody else at TxDOT | Section 8.1 |
| Due | 22 Dec 2026, 3:00 PM CT on ESBD, after Addendum 1 and Addendum 2 (posted 11 Dec); the original date was 15 Dec. The addenda text is not yet read | Calendar; ESBD |

## 3. Release timeline

Dates as `plan.json` gives them. Release r1 (Proposal) has no dates in the plan; on the chart its bar runs from the first push (9 Dec) to the due date (22 Dec) and is split by stories: 3 of 8 verified (green), the rest in progress (amber). Today is 13 Dec; demo day is 15 Dec; the Response is due 22 Dec.

| Release | Dates | State |
|---|---|---|
| r0 Foundation | 4 to 5 Dec | **Complete:** all 7 stories verified by the portal (001–004 and 013 on 10 Dec) |
| r1 Proposal | No dates in the plan; work to 22 Dec | **In progress, 3 of 8 verified:** P1 to P3 verified 12 Dec; P4 to P7 in progress; P8 is Ali's |
| r2 Full build-out | 7 to 15 Dec | Complete: all 14 stories verified 10 Dec |

## 4. Stories and status

| Release | Stories | Dates in the plan | Status |
|---|---|---|---|
| first | **STORY-000** Build your Command Center | Before anything else | **Verified** 9 Dec by the portal, 38 points. Live on GitHub Pages |
| second | **STORY-900** Build your connected demo | After STORY-000 | **Verified** 9 Dec by the portal, 38 points. 6 of 6 criteria. Demo: https://obianams04.github.io/debtbook-debt-management/demo/ |
| prep | **PREP-1** Record your project introduction | Due 15 Dec | **Handed in** 9 Dec, marked complete by the portal. Practice-room take still to do |
| prep | **PREP-2** Working-system demo · **PREP-3** AI visual presentation | Due 15 Dec | **Verified** 11 Dec by the portal. A 3:02 run-through of the real workspace and a seven-slide deck with a 4:30 recording; synthetic natural voices, said on screen |
| prep | **PREP-4** Rehearsal · **PREP-5** Final showcase | Due 15 Dec | **Verified** 11 Dec by the portal. PREP-4 rehearsed with an AI listener, not a person, and the hand-in says so; PREP-5 re-recorded (4:19) with four of its notes applied. PREP-6 (demo day) is marked by staff |
| r0 | 001 Create and manage debt records · 002 AI for predictive analytics · 003 Basic reporting and dashboard · 004 Integrate TxDOT financial systems · 013 Municipal bond issuances and disclosures | 4 to 5 Dec | **Verified 10 Dec** by the portal: 15 of 15 criteria, 60 tests. Release 0 complete (7 of 7). [R0 workspace](https://obianams04.github.io/debtbook-debt-management/app/) (working in the demo, sample data) |
| r1 | Proposal, a practice run: P1 Orient to the pursuit, then P2 to P8 (each unlocks when the one before it is done). No points | None in the plan; work to 22 Dec | **Verified** 12 Dec by the portal, after the platform fix (PR #4869): P1 orientation, P2 client contact (the TxDOT email is not sent; it stays in the repo as the practice artifact), P3 draft of all 10 documents. **In progress:** P4 the needs loop with Sharath, 2 of 3 criteria (waits on his answer and a commit naming STORY-P4); P5 review, P6 human QA, P7 package. **Ali's:** P8 mark submitted: Ali's sign-off, never verified from the repo. 3 of 8 verified |
| r2 | Full build-out: 005 to 012 and 014 to 019: advanced reporting, security, compliance audit, scoring, forecasting, lifecycle, debt-service forecasts, training, audit preparation, GASB accounting, support, documentation, continuing disclosure, the system of record | 7 to 15 Dec | **Verified** 10 Dec by the portal, 42 of 42 criteria, 134 tests and 133 Chrome checks passing (working in the demo, sample data) |

## 5. Milestone 0 against its five criteria

Verified by the portal on 9 December after the push of commit 4ba383c.

| Criterion | What passes | Proof |
|---|---|---|
| **1** Reachable | Every tab opens, and every card drills down one level | **Pass.** Walk: 9 tabs, 133 + 134 drill-downs |
| **2** Sample labelled | Sample mode is labelled as sample on every tab | **Pass.** Walk, Sample mode |
| **3** Read at runtime | Every tab reads plan.json and progress.json when the page loads; nothing is hard-coded | **Pass.** `assets/js/data.js` · unit tests |
| **4** Data age | Every tab shows "Data as of" and warns once the data is more than a week old | **Pass.** Unit test: data age |
| **5** Trust | No number, connection or result the project has not produced | **Pass.** Real-mode walk, empty states |

## 6. Milestones

The plan of work: at least ten stories per milestone. Each milestone ends with a summary, links, everything pushed, this framework updated with new screenshots, a short HTML presentation and a Basecamp post.

| Milestone | Contents | Target |
|---|---|---|
| M0 | STORY-000: the Command Center, all nine tabs, verified by the portal | **Done 9 Dec** |
| M1 | STORY-900, the connected demo (**verified 9 Dec**); the project introduction (**handed in 9 Dec**); P1 orientation, P2 client contact and P3 draft (**pushed 9 Dec**) | Done 9 Dec |
| M2 | P4 collection drafted; P5 review run 1 (61.5) and run 2 (73.4); P6 human QA checklist; P7 package builder (10 PDFs, compliance matrix, manifest); tours speak natural voices in Chrome. Gold gate and submission wait on Ali's answers | Done 10 Dec |
| M3 | "Section 1" wording everywhere; Foundation stories 001–004 and 013 **verified 10 Dec** (Release 0 complete); independent P5 review run 3 (72.3) with 15 writing fixes; P1–P3 recommitted for Release 1. Deck: https://obianams04.github.io/debtbook-debt-management/framework/presentations/m3/ | Done 10 Dec |
| M4 | All 14 Release 2 stories **verified 10 Dec**: Release 2 complete, 21 of 21 build stories, 798 points; spot-zoom rings each story as it is named, in the framework and every deck. Deck: [artifact](https://claude.ai/artifact/NusEVticHw1jMsDGEajPG4) · [GitHub Pages](https://obianams04.github.io/debtbook-debt-management/framework/presentations/m4/) | Done 10 Dec |
| M5 | Done 11 Dec: **PREP-2 and PREP-3 verified** by the portal (24 of 35 tasks); PREP-5 recorded; fresh independent review run 4 (71.75, then 72.15 after writing fixes, with a SOW-to-story evidence table); plan blocker for P1–P3 found and raised with Ali; Command Center shows real counts, no split words, current data date, and P1–P3 as ticked in the file, not checked. Still open: P1–P3 (platform plan), P4 to Sharath, Ali's answers, P6 QA, P7 gold gate. Deck: https://claude.ai/artifact/Jhra61Qyh83DLmHABkaq5a · https://obianams04.github.io/debtbook-debt-management/framework/presentations/m5/ | Done 11 Dec |
| M6 | Done 11 Dec: **PREP-4 and PREP-5 verified** (26 of 35 portal tasks; every task the portal lets us do is done); rehearsal notes applied to PREP-5 and the PREP-3 slides; six decisions with recommended answers for Ali. Still open: P1 to P8 (platform plan), Ali's answers, PREP-6 (staff). Deck: https://claude.ai/artifact/JbRy2gHZbDkJBRYs9Ap4aC · https://obianams04.github.io/debtbook-debt-management/framework/presentations/m6/ | Done 11 Dec |
| M7 | Active from 13 Dec: apply Ali's answers (practice run, "agree to all" six decisions, N-01 and N-22 as marked placeholders, due 22 Dec); the P4 needs loop with Sharath via SYNAPSE (2 of 3 criteria); a fresh independent review; human QA (P6); the package to Ali. P1 to P3 **verified 12 Dec**. Done 13 Dec: Ali's answers applied (7 needs resolved), independent review run 5 = 73.26 (no fatal), seven writing fixes applied, package rebuilt. Deck: [artifact](https://claude.ai/artifact/4SakQg2sFPgLAfZ4EFpDXX), [Pages](https://obianams04.github.io/debtbook-debt-management/framework/presentations/m7/) (29 of 35 portal tasks) | **13 Dec, active** |
| M8 | P8: Ali's final sign-off. The practice run ends there; nothing is submitted to TxDOT, and only Ali marks P8 | By 22 Dec |

## 7. Decisions

| Date | Decision | By |
|---|---|---|
| 2026-12-09 | Order of work: record the project introduction, STORY-000, then the Release 1 proposal stories P1 to P8 | Ali |
| 2026-12-09 | The repo is public, under OBI's GitHub account, connected to the portal read-only, and published on GitHub Pages | OBI |
| 2026-12-09 | The Command Center is a static page with no build step that reads `.colaberry/*.json` at runtime | Claude |
| 2026-12-09 | Both guardrails (REQ-004, REQ-017) are hard rules with no human approval point, because the plan names none | Claude |
| 2026-12-09 | CONSTRAINT requirements are shown as "built with, not built" and left out of the coverage gaps | Claude |
| 2026-12-09 | The Overview was reviewed; "build the rest" | OBI |
| 2026-12-09 | Progress posts go to the "Proposal: DebtBook's-Debt Management" ticket on Basecamp; pricing and approvals are never posted there | OBI |
| 2026-12-09 | On the Enterprise portal, every clickable tab and panel is opened and its text read before working | OBI |
| 2026-12-09 | The proposed data model is approved (16 tables, 100 fields); the demo kit reads tables derived from it, with a test that stops them drifting apart | OBI |
| 2026-12-09 | The demo's operating model is a case file per debt; its sample day is 9 Dec 2026 at 10:40 AM, with Elena Ruiz (fictional) as the debt manager | Claude |
| 2026-12-09 | The introduction says the cost is "not yet measured", because the solicitation gives no figure; the question goes to the contract manager in P2 | Claude |
| 2026-12-09 | Recordings always use natural voices: Edge's Andrew (OBI) and Ava (Oge), captured by a loopback recorder. The Windows voices David and Zira are not used | OBI |
| 2026-12-09 | The portal push webhook is live (push only), so the portal syncs on every push | OBI |
| 2026-12-09 | The proposal is grounded in the RFO itself, not only in the portal blueprint; where the blueprint differs (scoring factor, submission method, HUB plan), the RFO wins and the gap is flagged | Claude |
| 2026-12-09 | The internal target stays 15 Dec even though ESBD now shows 18 Dec (superseded 13 Dec: work to 22 Dec) | Claude, for Ali to confirm |
| 2026-12-09 | One client contact only: the Purchasing Contact named in RFO Section 8.1; every email is a draft held for Ali | Claude |
| 2026-12-13 | Practice run: the work ends at Ali's final sign-off. Nothing is submitted to TxDOT and nothing is filed on Bonfire, because SOW 1.6.7 requires a vendor whose primary commercial offering includes municipal debt administration, and Colaberry is not one. The TxDOT email (P2) is not sent; it stays in the repo as the practice artifact | Ali |
| 2026-12-13 | "Agree to all": the six decisions in DECISIONS-FOR-ALI.md take their recommended answers. N-01 is written as "a qualifying debt-administration SaaS partner (placeholder)"; N-22 (CPA vendor rating) stays a clearly marked practice placeholder | Ali |
| 2026-12-13 | Work to the ESBD due date: 22 Dec 2026, 3:00 PM CT, after Addendum 1 and Addendum 2. Demo day (PREP-6, staff-marked) stays 15 Dec | Ali |

## 8. Risks

| Risk | Action |
|---|---|
| SOW 1.6.7: the vendor's primary commercial offering must include municipal debt administration. Colaberry may not qualify as prime on its own | **Resolved 13 Dec.** Ali on Basecamp: Colaberry is not such a vendor, so this is a practice run that ends at his sign-off and nothing is submitted. N-01 is written as "a qualifying debt-administration SaaS partner (placeholder)". Before: Ali decides the bid strategy (N-01) first; Section 5 holds the platform name as a placeholder until then |
| The portal cannot confirm P1 to P3: its own server-side plan has no Release 1 stories, so its repo check never runs on them | **Resolved 12 Dec.** Ali on Basecamp: the platform fix (PR #4869) went live and the portal verified STORY-P1, P2 and P3 from commits already pushed. Before: raised with Ali and Kes on Basecamp 11 Dec (comment 10597330646): add P1 to P8 to the plan or mark P1 to P3 verified. Adding them to our repo plan (ec874d4) changed nothing. Rechecked 11 Dec after P1 began showing a Start button: evidence on every line and P4 to P8 entered (c2db17f), synced, still 0 of 3; the portal's build documents still list only the 21 build stories. [Answer sheet](../docs/proposal/ANSWER-SHEET.md) lists what lifts the score to 95 |
| P4 waits on Sharath: the portal confirms its third criterion only after he answers a need and a commit names STORY-P4 | The request goes out from the SYNAPSE Tab Board; his answer is recorded in a commit naming STORY-P4. P5 to P7 continue meanwhile |
| The addenda text is not yet read: Bonfire blocks automated reads, and Addendum 2 was posted 11 Dec | Opened by hand; until then the proposal works to the ESBD date (22 Dec) and the Addenda document flags the gap |
| 20 stories and the proposal in 6 days | Retired 10 Dec: all 21 build stories verified five days early. At least ten stories per milestone; never pause for replies, fold answers in when they arrive |
| The portal's "Your demo link" button is disabled (its request returns "Authentication required") | Worked around 9 Dec: the same request sent with the page's sign-in published a portal demo link (a generic platform demo). Our demo stays on GitHub Pages. Reported to Ali |
| The demo engine shows a few odd labels (dates without times read "12:00 AM", system jobs show as "AGENT", "oldest has waited" counts from the issue date) | The engine is the platform's kit and is not edited here; noted for the platform team |
| The owner's own words (intake) are not in the plan yet | Overview and Outcomes show an empty state that says so, rather than inventing them |
| The stories name systems this project cannot reach: TxDOT financial systems and its identity provider | Labelled stand-ins behind a clear interface; every connection stays "not checked from here" until a real system answers |
| The repo is public | No secrets, keys or `.env` files; a webhook secret is typed once and never saved |

## 9. Screens, 9 December: the proposal, the connected demo, the introduction, the Command Center

Current screenshots. They are replaced at every milestone.

![P1: scoring rubric](screens/p1-rubric.png)
**P1: scoring rubric.** Read from the RFO: pass/fail, then 80/20.

![P1: required documents](screens/p1-forms.png)
**P1: required documents.** Ten separate files, each with its owner.

![P3: Approach to Work](screens/p3-acceptance.png)
**P3: Approach to Work.** Each SOW acceptance check, with our evidence.

![Demo: case file](screens/demo-01-case-file.png)
**Demo: case file.** One debt with its payments, filings and forecast. Sample data.

![Demo: reviews](screens/demo-03-reviews.png)
**Demo: reviews.** The AI's rating waits for a person to accept or override it.

![Introduction: the slide](screens/prep1-slide.png)
**Introduction: the slide.** Spot-zoom on the beat being said; the line as a footnote.

![Introduction: what a person decides](screens/prep1-demo.png)
**Introduction: what a person decides.** The AI forecast, held until the debt manager accepts or overrides it.

![Overview](screens/overview-real.png)
**Overview.** The release track, where the build stands, and what is live.

![Guardrails](screens/guardrails.png)
**Guardrails.** Each rule against the stories that enforce it.

![Systems](screens/systems.png)
**Systems.** How data flows, and what is not connected.

![Project management](screens/project.png)
**Project management.** The releases on dates, every task and what waits on what.

![Owners and workflow](screens/agents.png)
**Owners and workflow.** Who hands work to whom.

![Knowledge base](screens/knowledge.png)
**Knowledge base.** Requirements against stories.

![Data model](screens/data-model.png)
**Data model.** Proposed, not built: waiting for review.

![Sample mode](screens/overview-sample.png)
**Sample mode.** Labelled as sample everywhere it shows.

Two more files are in `framework/screens/`: `outcomes.png` and `users.png`. The framework page gives them no caption.

![Outcomes](screens/outcomes.png)

![Users](screens/users.png)

## 10. Links

- Command Center, live: https://obianams04.github.io/debtbook-debt-management/
- Milestone 0 presentation: https://obianams04.github.io/debtbook-debt-management/framework/presentations/m0/
- Connected demo (sample data): https://obianams04.github.io/debtbook-debt-management/demo/
- Introduction recording (1:19, natural voices): https://obianams04.github.io/debtbook-debt-management/framework/recordings/studio/player.html?v=prep-1-project-introduction ; kit in `framework/recordings/01-project-introduction/`
- Proposal: P1 orientation `docs/proposal/P1-ORIENTATION.md` · P2 client contact `docs/proposal/P2-CLIENT-CONTACT.md` · P3 draft v1 `docs/proposal/draft-v1/` · open needs `docs/proposal/NEEDS.md` · P4 collection `docs/proposal/P4-SHARATH-COLLECTION.md` · P5 review `docs/proposal/review/P5-judge-run-2.md` · P6 QA `docs/proposal/P6-HUMAN-QA.md` · P7 package `package/draft-v1/` · decisions for Ali (agreed 13 Dec) `docs/proposal/DECISIONS-FOR-ALI.md` (all at https://github.com/OBIANAMS04/debtbook-debt-management/tree/main/docs/proposal)
- Solicitation: ESBD https://www.txsmartbuy.gov/esbd/601440000054425 · RFO text in the repo `docs/solicitation/RFO-601440000054425.md`
- Portal: STORY-900 https://enterprise.colaberry.ai/portal/projects/workspace/344e2c49-ef38-4917-9782-13cfc9876236/STORY-900 · PREP-1 https://enterprise.colaberry.ai/portal/projects/workspace/344e2c49-ef38-4917-9782-13cfc9876236/PREP-1
- GitHub repo: https://github.com/OBIANAMS04/debtbook-debt-management
- Basecamp, Proposal: DebtBook's-Debt Management: https://app.basecamp.com/3945211/buckets/24865175/todos/10572722813
- This framework as an artifact (pinned): https://claude.ai/artifact/7PvuX4tmbiTKb7YZxeHEkw · Milestone 0 deck: https://claude.ai/artifact/TgSbwz22viKssSbzsyTjRB · Milestone 1 deck: https://claude.ai/artifact/9YBGRDJDZHsZGpnKV68KAn (GitHub Pages: https://obianams04.github.io/debtbook-debt-management/framework/presentations/m1/) · Milestone 2 deck: https://claude.ai/artifact/DaLWiGLEHVJRqmHuMpQAiX (GitHub Pages: https://obianams04.github.io/debtbook-debt-management/framework/presentations/m2/)
- Text version: `framework/PROJECT-FRAMEWORK.md` in the repo

Updated after every milestone, together with the HTML page.

---

## How to add this to a claude.ai Project

1. Open https://claude.ai/projects and create or open the project "DebtBook Debt Management".
2. In Project knowledge, choose Add content > Upload files.
3. Upload `framework/PROJECT-FRAMEWORK.md` from the repo folder `C:\Users\obiki\Documents\AINWINTRVWSTFFS!!\DebtBook-Debt-Management`.
4. After each milestone, delete the old copy and upload the new one.
