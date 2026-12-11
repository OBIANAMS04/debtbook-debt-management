# Demo prep: hand-in texts for PREP-2, PREP-3, PREP-4 and PREP-5

What to paste into each portal step, and the link to hand in. PREP-1 was handed in on 9 December (see
`framework/recordings/01-project-introduction/portal-fields.md`). PREP-4 was rehearsed on 11 December with an AI listener, not a
person (see its section below; OBI chose this because the whole project is a rehearsal on sample data).

**Please read first.** These recordings are not live takes. Two synthetic natural voices narrate them: OBI is
Microsoft's Andrew (male) and Oge is Microsoft's Ava (female). The screen in PREP-2 and PREP-5 is the real DebtBook
workspace (`app/index.html`), clicked for real while it records. It is working in the demo, on made-up sample data,
and nothing is connected to TxDOT. Each hand-in text below says this too.

How they were made: `framework/recordings/studio/` (plans in `plans.mjs`, recorder `record.mjs`, check `verify.mjs`).
Every spoken sentence appears as a caption along the bottom. As the narrator names a box, the screen zooms in on it and
rings it; there is no mouse pointer.

---

## PREP-2 · Record Your Working-System Demo

**Link to hand in:**
https://obianams04.github.io/debtbook-debt-management/framework/recordings/studio/player.html?v=prep-2-working-system-demo

**Length:** 3:02 · 25 narrated lines

**Text to paste:**

> A first, rough run-through of the DebtBook demo, start to finish, in the real working system. It shows the problem
> (TxDOT's debt book and continuing disclosure filings need one system of record with reminders and an audit history;
> what a missed filing costs TxDOT is not yet measured). Then the one moment, live: the overdue Series 2020B event
> notice. The disclosure officer runs the reminder job, opens the filing's history, and logs the filing, and the system
> marks it filed late. Then the guardrail: a finance analyst runs a forecast, tries to accept his own forecast and is
> refused, and the debt manager accepts it as the second person. Every step shows up in the audit log.
> The narration uses synthetic natural voices (Andrew and Ava) over the real workspace, not a live take. It is
> working in the demo, on made-up sample data, and nothing is connected to TxDOT.

### Watch-back notes (what to fix in PREP-5)

Written after watching the take back, start to finish.

1. **The thread starts too late.** It never says who the system is for until about 40 seconds in. The opening should
   name the person (the debt manager and the disclosure officer) and promise the one moment in the first breath.
2. **Jargon.** "Native continuing disclosure tracking", "event notice" and "in-app notice" are never explained. A
   listener from outside municipal finance would not know a continuing disclosure filing is a notice TxDOT owes its
   bondholders.
3. **It rushes the results.** "Refused: the person who ran a forecast cannot review it" comes right after the click,
   with no beat of silence, so the guardrail lands as a passing remark.
4. **Only half the guardrail.** It shows the self-review refusal, but not role control (a debt manager may not run
   the reminder job), which the workspace also enforces and logs.
5. **The AI claim is not stated honestly out loud.** The forecast comes from a rules-based stand-in for the AI model,
   and no outside AI service is called. That is only in small print on the screen; the narration should say it.
6. **The audit proof is vague.** The ring covers the whole audit table instead of the refused rows, so the viewer has
   to take "all of it is in the audit log" on trust.
7. **No ending.** "So that's it?" and "Thanks" end it without a recap of the three beats, and without saying how the
   outcome would be measured at TxDOT.
8. **Small:** the screen zooms out and back in around each click, which looks jumpy. This is a side effect of the
   recorder, and it stays in PREP-5.

---

## PREP-3 · Record Your AI Visual Presentation

**Link to hand in (slides):**
https://obianams04.github.io/debtbook-debt-management/framework/presentations/prep-3/

**Recording of the slides (same words):**
https://obianams04.github.io/debtbook-debt-management/framework/recordings/studio/player.html?v=prep-3-ai-visual-presentation

**Length:** 4:30 · 7 slides · 48 narrated lines

**Text to paste:**

> Seven slides that frame the DebtBook demo; they do not replace it. What it does, in one line: DebtBook keeps every
> TxDOT bond, its payment schedule and its disclosure filings in one system of record, reminds people before a filing
> is due, and holds every AI draft until a person accepts it. Who it is for, by role: debt manager, disclosure officer,
> finance analyst, risk reviewer, auditor, administrator and vendor staff. The one moment and the guardrail are shown
> as screenshots of the real workspace. The number it moves: the risk of a late or missed filing. At TxDOT that is not
> yet measured, because the solicitation gives no cost for a missed filing. What the demo measures: 21 of 21 build
> stories verified on the portal, 68 of 68 criteria, 134 unit tests and 133 of 133 real Chrome checks, with every
> forecast reconciling to the cent. How we would know at TxDOT: take last year's late filings and staff hours per
> filing as the baseline, and count the same two numbers after go-live.
> The red "Take the guided tour" button reads each slide aloud with captions. The narration uses synthetic natural
> voices (Andrew and Ava), not a live take. Working in the demo, on sample data; nothing is connected to TxDOT; no
> pricing. The proposal is still a draft.

---

## PREP-4 · Record Your Stakeholder Update (rehearsal)

**Honest label: rehearsed with an AI listener, not a real person.** OBI asked for this on 11 December because the
whole project is a rehearsal on made-up sample data. The listener was a fresh Claude agent with no knowledge of the
project. It was given only what an audience gets: the full spoken transcript of PREP-2, PREP-3 and PREP-5, and one
frame from each. No person watched it or gave feedback.

**Text to paste (Write it):**

> Who: an AI listener, not a person. Because this whole project is a rehearsal on sample data, I rehearsed with a
> fresh Claude agent that knew nothing about DebtBook and saw only what an audience sees: the full spoken transcript of
> my run-through, my AI slides and my final showcase, plus one frame from each. No person watched it.
>
> What it told me, against the three questions:
> 1. The problem: mostly clear, but only in the showcase ("a filing deadline can slip past"). Earlier parts only
>    gestured at it.
> 2. What it did: clear ("an overdue filing was caught, reminded, and closed, and marked late; an AI forecast waited
>    for a second person; every step is in the audit log").
> 3. What stops it going wrong: mostly clear (the second-person rule and the append-only log), but it asked who runs
>    the reminder job if nobody presses the button.
>
> Its notes, most important first: (1) who triggers the reminder job; (2) "reconciles to the cent" is unexplained;
> (3) the slides and run-through repeat each other; (4) "AI" is promised before the rules-based stand-in is explained;
> (5) four statistics in one breath on a slide; (6) the stakes feel small because the cost is not measured.
>
> What I changed in the final showcase (PREP-5, re-recorded the same day): it now says the reminder job is pressed by
> hand for the demo and is built to run on a schedule as the system scheduler; it opens with "you have seen the pieces,
> here it is once, end to end"; it says the forecast is a rules-based stand-in for AI before showing it; and it states
> the stakes without a made-up figure. Notes 2 and 5 concern the PREP-3 slides, already handed in; I will carry them
> into the demo-day talk.
>
> What is not tested: how a real person reacts. That still needs a live run. Working in the demo, on sample data;
> nothing is connected to TxDOT.

Listener's full notes: `docs/demo-prep/PREP-4-REHEARSAL.md`.

---

## PREP-5 · Record Your Final Showcase

**Link to hand in:**
https://obianams04.github.io/debtbook-debt-management/framework/recordings/studio/player.html?v=prep-5-final-showcase

**Length:** 4:19 · 31 narrated lines (re-recorded 11 December after the PREP-4 rehearsal)

**Text to paste:**

> The finished recording of the DebtBook demo, in the real working system. It applies the eight notes from watching
> the PREP-2 run-through back:
> - It names who the system is for and promises the moment in the first breath.
> - It explains continuing disclosure filings in plain words.
> - It leaves a beat of silence after each result.
> - It shows both guardrails: a role refusal (the debt manager may not run the reminder job) and the self-review
>   refusal (the person who ran a forecast cannot accept it).
> - It says out loud that the forecast is a rules-based stand-in for the AI model, with no outside AI service called.
> - It rings the exact refused entries in the audit log.
> - It ends with a recap and with how the outcome would be measured at TxDOT. That outcome is not yet measured.
>
> After the PREP-4 rehearsal (an AI listener, not a person) it also applies four of the listener's notes: it opens
> with "you have seen the pieces, here it is once, end to end"; it says plainly that the forecast is a rules-based
> stand-in for AI before showing it; it says the reminder job is pressed by hand for the demo and is built to run on a
> schedule; and it states the stakes without a made-up figure (a late notice has to be reported as late). The narration uses synthetic natural voices (Andrew and Ava) over the real
> workspace, not a live take. It is working in the demo, on made-up sample data, and nothing is connected to TxDOT.

---

## Screens

One frame from each recording: `framework/screens/prep-2.png`, `framework/screens/prep-3.png`,
`framework/screens/prep-5.png`.
