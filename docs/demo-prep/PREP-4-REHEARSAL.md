# PREP-4 rehearsal: the listener's notes (11 December 2026)

Listener: a fresh Claude agent (AI, not a person), given only the spoken transcript of PREP-2, PREP-3 and PREP-5 and one frame from each. Its report, unedited:

## Rehearsal feedback (first-time listener)

## The three questions

1. **What was the problem?** Mostly yes.
   Quote: "A filing deadline can slip past. The solicitation asks for one system of record that tracks every filing, reminds people, and keeps an audit history." (final showcase). The run-through and slides only gesture at it ("The solicitation asks for..."), so the problem is clear only in the showcase.

2. **What did it do?** Yes.
   Quote: "An overdue filing was caught, reminded, and closed, and marked late. An AI forecast waited for a second person. And every step is in the audit log."

3. **What would stop it going wrong?** Mostly yes.
   Quote: "Refused: the person who ran a forecast cannot review it. A second person has to." Plus the append-only log. Partly unclear: what stops a filing being forgotten if nobody runs the reminder job?

## Notes, most important first

1. **Who triggers the reminder job?** In the demo a person "runs the reminder job". I assumed a real system sends reminders on its own, so this sounds like a manual step. Replacement: "In the demo I press the button so you can see it. In production this would run on a schedule; that scheduling is not shown here."

2. **"Reconciles to the cent" is unexplained.** Replacement: "Reconciles to the cent means the yearly forecast amounts add up exactly to what is still owed, with no rounding gap."

3. **The slides and the run-through repeat each other.** The overdue notice, the second-person rule and "not measured" each get told three times, and the 2.28 billion figure twice. Replacement for the showcase opening: "You have seen the pieces. Here it is once, end to end, in four minutes."

4. **"AI" is overpromised, then walked back.** The showcase opening says "refuse to let an AI forecast through", but the stand-in is explained only halfway through. Replacement: "The forecast is from a rules-based stand-in for AI, so we can show the control that would apply to a real model."

5. **The slide stats are dense and rushed.** "21 of 21 stories, 68 of 68 criteria, 134 unit tests, 133 of 133 real Chrome checks" is four numbers in one breath, and "stories" and "criteria" are never defined. Replacement: "Everything we set out to build was checked: 21 features, each tested, and all pass. These are the demo's own tests, not TxDOT results."

6. **The "moment" is a small thing.** I did not feel the stakes of a missed filing, because the cost is "not yet measured" (honest, but flat). Replacement: "If a notice to bondholders goes in late, TxDOT has to record that it was late. We don't have a cost figure, and I won't invent one, but we make sure it can't slip unseen."

## Visual notes
- prep-2 frame: the red refusal banner is clear and well ringed. The small grey "Method: forecast-v1..." line is struck through or too faint to read.
- prep-3 frame: the slide is cropped at the left, so the title reads "of a late filing: measured honestly" and the bars are cut off.
- prep-5 frame: the audit row is highlighted well, but the "Before / after" detail is never explained.

---

What I did with note 1: its suggested wording was wrong about the demo, which does model the reminder job as a scheduled system job (it is just not on a timer). The final showcase now says: "In the demo I press the button so you can see it. The same job is built to run by itself on a schedule, as the system scheduler, and its runs are audited too."
