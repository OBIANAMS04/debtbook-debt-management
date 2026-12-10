# DebtBook Debt Management — Project Framework

The TxDOT Debt Management System build: 20 requirements, 19 plan stories in three releases, plus STORY-000 (the Command Center) and STORY-900 (the connected demo). One page for every track: the proposal and the build.

**Solicitation:** TxDOT · **Proposal due:** 15 December 2026, 3:00 PM CT (Bonfire)
**Last updated:** 9 December 2026 · **Owner:** OBI · **Decision makers:** Ali, Kes · **Also on the ticket:** Ram

> Working in the demo, on proposed data. Nothing here is running in production, and nothing is connected to a TxDOT system.

---

## 1. Where it stands

| Item | Value | Note |
|---|---|---|
| Points | **76** | STORY-000 and STORY-900, both verified by the portal on 9 Dec |
| Stories verified | **2 of 21** | 19 plan stories, plus STORY-000 and STORY-900 |
| Checks | **26 + walk** | 26 unit tests pass; the demo's 26 screens and the Command Center's 9 tabs walked, none broken |
| Days to demo day | **6** | Demo day and proposal due date: Tuesday 15 December 2026 |

## 2. Waiting on

1. **Claude: P1, Orient to the pursuit.** Open on the portal now. P1 to P8 arrived with the sync, so no Tab Board request is needed.
2. **OBI: record the introduction in a practice room.** The PREP-1 hand-in is complete on the portal. The 90-second recording still has to go in through a practice room (Practice stage), by hand: Zoom blocks automated joins. The take to share is in `framework/recordings/videos/`.
3. **Ali: the "Your demo link" button.** The portal's demo-link panel says "Could not read your demo settings just now": its request returns "Authentication required" while every other portal request works, so the button stays disabled. The demo itself is live on GitHub Pages.
4. **OBI, optional: natural voices.** The recording uses the built-in Windows voices (David, Zira). An Azure AI Speech key in OBI's own environment switches it to natural voices (Andrew, Ava) on the next take.
5. **OBI, optional: the push webhook.** Without it, press "Sync from GitHub" after each push. Setting it up needs OBI's GitHub password in the browser.

## 3. Release timeline

Dates as `plan.json` gives them. Release r1 (Proposal) has no dates and no stories in the plan yet. Today is 9 Dec; demo day is 15 Dec.

| Release | Dates | State |
|---|---|---|
| r0 Foundation | 4 to 5 Dec | Past its dates, nothing verified |
| r1 Proposal | No dates in the plan yet | Waiting |
| r2 Full build-out | 7 to 15 Dec | Not started |

## 4. Stories and status

| Release | Stories | Dates in the plan | Status |
|---|---|---|---|
| first | **STORY-000** Build your Command Center | Before anything else | **Verified** 9 Dec by the portal, 38 points. Live on GitHub Pages |
| second | **STORY-900** Build your connected demo | After STORY-000 | **Verified** 9 Dec by the portal, 38 points. 6 of 6 criteria. Demo: https://obianams04.github.io/debtbook-debt-management/demo/ |
| prep | **PREP-1** Record your project introduction | Due 15 Dec | **Handed in** 9 Dec, marked complete by the portal. Practice-room take still to do |
| r0 | 001 Create and manage debt records · 002 AI for predictive analytics · 003 Basic reporting and dashboard · 004 Integrate TxDOT financial systems · 013 Municipal bond issuances and disclosures | 4 to 5 Dec | **Past due**, not started |
| r1 | Proposal: P1 Orient to the pursuit, then P2 to P8 (each unlocks when the one before it is done) | None in the plan | **Next.** P1 is open on the portal |
| r2 | 005 to 012 and 014 to 019: advanced analytics, security, compliance audit, AI scoring, forecasting, lifecycle, debt-service forecasts, training, audit preparation, GASB accounting, support, documentation, continuing disclosure, the platform | 7 to 15 Dec | **Not started** |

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

Each milestone ends with a summary, links, everything pushed, this framework updated with new screenshots, a short HTML presentation and a Basecamp post.

| Milestone | Contents | Target |
|---|---|---|
| M0 | STORY-000: the Command Center, all nine tabs, verified by the portal | **Done 9 Dec** |
| M1 | STORY-900, the connected demo (**verified 9 Dec**); the project introduction (**handed in 9 Dec**); P1 Orient to the pursuit (next) | 10 Dec |
| M2 | The proposal stories, P2 to P8, each reviewed by a person | 11 to 13 Dec |
| M3 | The Foundation stories (001 to 004, 013) and the demo recordings | 14 Dec |
| M4 | Demo day and final sign-off to Ali | 15 Dec |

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

## 8. Risks

| Risk | Action |
|---|---|
| 20 stories and the proposal in 6 days; Foundation is already past its dates | The proposal first (it is what is due); milestones of three to five stories; the build continues after submission as the plan says |
| The portal's "Your demo link" button is disabled (its request returns "Authentication required") | The demo is public on GitHub Pages meanwhile; reported to Ali with the evidence |
| The demo engine shows a few odd labels (dates without times read "12:00 AM", system jobs show as "AGENT", "oldest has waited" counts from the issue date) | The engine is the platform's kit and is not edited here; noted for the platform team |
| The owner's own words (intake) are not in the plan yet | Overview and Outcomes show an empty state that says so, rather than inventing them |
| The stories name systems this project cannot reach: TxDOT financial systems and its identity provider | Labelled stand-ins behind a clear interface; every connection stays "not checked from here" until a real system answers |
| The repo is public | No secrets, keys or `.env` files; a webhook secret is typed once and never saved |

## 9. Screens, 9 December: the connected demo, the introduction, the Command Center

Current screenshots. They are replaced at every milestone.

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
- Portal: STORY-900 https://enterprise.colaberry.ai/portal/projects/workspace/344e2c49-ef38-4917-9782-13cfc9876236/STORY-900 · PREP-1 https://enterprise.colaberry.ai/portal/projects/workspace/344e2c49-ef38-4917-9782-13cfc9876236/PREP-1
- GitHub repo: https://github.com/OBIANAMS04/debtbook-debt-management
- Basecamp, Proposal: DebtBook's-Debt Management: https://app.basecamp.com/3945211/buckets/24865175/todos/10572722813
- This framework as an artifact (pinned): https://claude.ai/artifact/7PvuX4tmbiTKb7YZxeHEkw · Milestone 0 deck: https://claude.ai/artifact/TgSbwz22viKssSbzsyTjRB
- Text version: `framework/PROJECT-FRAMEWORK.md` in the repo

Updated after every milestone, together with the HTML page.

---

## How to add this to a claude.ai Project

1. Open https://claude.ai/projects and create or open the project "DebtBook Debt Management".
2. In Project knowledge, choose Add content > Upload files.
3. Upload `framework/PROJECT-FRAMEWORK.md` from the repo folder `C:\Users\obiki\Documents\AINWINTRVWSTFFS!!\DebtBook-Debt-Management`.
4. After each milestone, delete the old copy and upload the new one.
