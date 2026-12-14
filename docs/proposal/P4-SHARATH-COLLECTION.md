# P4: one collection request to Sharath (TxDOT RFO 601440000054425)

STORY-P4 routes every open need to the person who can answer it ([NEEDS.md](NEEDS.md)). This page holds the
**single collection request to Sharath**. It goes out from the Tab Board's collection form, not as a personal email.
Any email about it carries "[Gov Proposal]" in its subject, so it reaches the proposal thread.

Status: **drafted, not sent.** The Tab Board form is sent from SYNAPSE (contract → Package/Needs). The needs for Ali
and Kes are on Basecamp ([comment 10593222875](https://app.basecamp.com/3945211/buckets/24865175/todos/10572722813#__recording_10593222875)).

## The request

**Subject:** [Gov Proposal] DebtBook / TxDOT RFO 601440000054425: nine facts and files for the Response

Sharath, the ESBD listing shows the Response due 22 Dec 2026, 3:00 PM CT (after Addenda 1 and 2). These nine items come from
the software publisher or our own records. Please answer each one in the form; a file upload is fine. Several
depend on N-01, Ali's choice of platform, so answer for that platform once Ali names it.

| Need | What we need | Where it is used | Why it matters |
|---|---|---|---|
| N-03 | The platform's standard implementation plan, in weeks per phase | Section 5, SOW 1.2 | TxDOT scores the approach (80 of 100 points) |
| N-04 | Delivery method (SaaS), supported browsers, login method (SSO or MFA), hosting region | Section 5 SOW 1.3; Section 8 Delivery Method | IRSR needs data inside the contiguous US |
| N-05 | The publisher's standard warranty text | Section 5 SOW 1.4 | Quoted, not paraphrased |
| N-06 | Support SLA: hours, channels, response times, availability target | Section 5 SOW 1.5 and 1.7.4; Section 8 | The acceptance table cites these numbers |
| N-07 | The GASB reporting outputs the platform produces (report names) | Section 5 SOW 1.6.9 | A named deliverable in the SOW |
| N-09 | SOC 1 Type 2 and SOC 2 Type 2 report dates; TX-RAMP certification level | Section 5 SOW 3 | The contract requires TX-RAMP certification (or TxDOT-approved provisional status) |
| N-10 | The platform's AI features, model provider, where processing happens, and whether AI can be switched off | Section 10 points i–xii | Section 10 must answer all twelve points |
| N-17 | The remaining fields of form 3-02 Execution of Response (not signature or SSN fields) | Section 1 | Pass/fail document |
| N-20 | Line items and the allowed "Requirement Category" values in form 8-08 | Section 8 | The form must be filled as TxDOT issued it |

Not in this request: signatures (N-15, N-21), owners' SSNs (N-16, entered on the form only), pricing (N-19)
and Ali's decisions. Those stay with Ali and Kes.

## After answers arrive

Sharath's answers come back into the Tab Board under **Needs you**. For each one:

1. Save it as `docs/proposal/answers/N-xx.json` with who answered, the date, the source and the text:
   `{ "need": "N-06", "answeredBy": "Sharath", "answeredOn": "2026-12-15", "source": "Publisher SLA, page 2", "text": "..." }`.
   Add `"replacements": [...]` (one text per placeholder, in file order) when the placeholders ask different things.
2. Dry run: `node scripts/apply-need-answer.mjs docs/proposal/answers/N-06.json`. It lists the placeholders it will fill.
3. Apply: add `--write`. Each `[PLACEHOLDER: N-xx]` becomes the answer with its source cited, and the need is
   marked **resolved** in NEEDS.md with who, when and the source. Running it twice changes nothing.
4. Rerun the package builder (`node scripts/build-proposal-package.mjs`) and the independent judge (P5).

The script refuses an answer with no answerer, date, source or text; an answerer the need is not routed to; and
any signature need (signatures go on the form itself). Tests: `tests/p4-needs-loop.test.mjs`.
