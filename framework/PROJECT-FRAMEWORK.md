# DebtBook Debt Management — Project Framework

The TxDOT Debt Management System build: 20 requirements, 19 plan stories in three releases, plus STORY-000 (the Command Center) and STORY-900 (the connected demo). One page for every track: the proposal and the build.

**Solicitation:** TxDOT · **Proposal due:** 15 December 2026, 3:00 PM CT (Bonfire)
**Last updated:** 9 December 2026 · **Owner:** OBI · **Decision makers:** Ali, Kes · **Also on the ticket:** Ram

> Working in the demo, on proposed data. Nothing here is running in production, and nothing is connected to a TxDOT system.

---

## 1. Where it stands

| Item | Value | Note |
|---|---|---|
| Milestone 0 | **Verified** | STORY-000, the Command Center, verified by the portal on 9 Dec, 38 points |
| Stories verified | **1 of 21** | 19 plan stories, plus STORY-000 and STORY-900 |
| Checks | **13 + walk** | 13 unit tests; 9 tabs and 267 drill-downs walked in Real and Sample mode, none broken |
| Days to demo day | **6** | Demo day and proposal due date: Tuesday 15 December 2026 |

## 2. Waiting on

1. **OBI: review the proposed data model.** 16 proposed entities covering all 20 requirements, in `command-center/data-model.json` and the Data model tab. No table is built until it is reviewed.
2. **OBI: record the project introduction.** Step 1 in Ali's kickoff (PREP-1, due 15 Dec). The kit is built when STORY-900 is under way.
3. **Claude: STORY-900, the connected demo.** Next in the chain. P1 ("Orient to the pursuit") and the rest of the proposal stories follow it.
4. **Ali, if the next sync does not fix it: the Proposal release is empty.** Release r1 (Proposal) has no stories in `plan.json`, and P1 to P8 are not in `progress.json`. If they do not arrive, it goes to Ali from the Tab Board, not by email.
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
| next | **STORY-900** Build your connected demo | After STORY-000 | **Next.** 0 of 6 criteria |
| r0 | 001 Create and manage debt records · 002 AI for predictive analytics · 003 Basic reporting and dashboard · 004 Integrate TxDOT financial systems · 013 Municipal bond issuances and disclosures | 4 to 5 Dec | **Past due**, not started |
| r1 | Proposal: P1 Orient to the pursuit, then P2 to P8 (named at kickoff, not in the plan file yet) | None in the plan | **Waiting** on STORY-900 |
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
| M1 | STORY-900, the connected demo; P1 Orient to the pursuit; the project introduction recording | 10 Dec |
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

## 8. Risks

| Risk | Action |
|---|---|
| 20 stories and the proposal in 6 days; Foundation is already past its dates | The proposal first (it is what is due); milestones of three to five stories; the build continues after submission as the plan says |
| The Proposal release is empty in the plan file | Re-sync; if still empty, ask Ali from the Tab Board |
| The owner's own words (intake) are not in the plan yet | Overview and Outcomes show an empty state that says so, rather than inventing them |
| The stories name systems this project cannot reach: TxDOT financial systems and its identity provider | Labelled stand-ins behind a clear interface; every connection stays "not checked from here" until a real system answers |
| The repo is public | No secrets, keys or `.env` files; a webhook secret is typed once and never saved |

## 9. Screens, 9 December: Milestone 0

Current screenshots of the Command Center. They are replaced at every milestone.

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
- Portal: STORY-000 in Project Studio: https://enterprise.colaberry.ai/portal/projects/workspace/344e2c49-ef38-4917-9782-13cfc9876236/STORY-000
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
