# PREP-1 · Project introduction · demo runbook

**Starting state.** The demo at `demo/index.html` (or the single file `demo/standalone.html`, which opens with a
double-click and needs no server). Press **Reset** in the demo if anything was clicked before, so the sample day is
back to 10:40 AM on Wednesday 9 December 2026. All data is made-up sample data. No production system is touched.

**Safe sample data.** The debt is Mobility Fund Bonds, Series 2020B (sample). The debt manager is Elena Ruiz, a
fictional person.

| # | Say before | Action | What the audience sees | Say after |
|---|---|---|---|---|
| 1 | "Here is what changes." | Open **Case file** (first item in the menu, `#case`) | The 2020B debt with bond issue, payment lines, disclosure filings, accounting, forecast and risk review | "One case file shows a debt with its payments, filings and forecast." |
| 2 | "Watch the disclosure filings." | Scroll to **Disclosure filings** | The event notice due Dec 8, 2026, "Not filed", status **overdue** | "It flags the event notice as overdue." |
| 3 | "So does the AI decide?" | Scroll to **Forecasts** | The 2027 forecast, AI assisted: Yes, Reviewed by: **Held for review** | "No. It drafts and holds them. The debt manager accepts or overrides each one." |

**Recovery path.** If the page shows the wrong screen, choose **Case file** from the menu. If something was clicked,
press **Reset**. If the browser cannot open the server copy, open `demo/standalone.html` directly.

**Backup plan.** Play the recording `framework/recordings/videos/prep-1-project-introduction.webm`, or show the
screenshots `command-center/screens/demo-01-case-file.png` and the slide alone and say the same words.
