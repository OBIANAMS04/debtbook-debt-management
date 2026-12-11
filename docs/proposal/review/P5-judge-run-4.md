# P5 · Independent judge, run 4: six checks on draft v1

Story: STORY-P5, "Review gates, the six checks". Judged 2026-12-10 against commit ec874d4.
Machine-readable copy: [P5-judge-run-4.json](P5-judge-run-4.json). Earlier runs:
[run 1](P5-judge-run-1.md), [run 2](P5-judge-run-2.md), [run 3](P5-judge-run-3.md).

**Who judged.** Run 4 is by a reviewer that did not write the draft. It took the method from run 3 (the
six checks, the weights and the gate) and read every document fresh; run 3's numbers were not used as a
starting point. No credit is given for anything behind a placeholder. Line numbers are in
docs/solicitation/RFO-601440000054425.md.

**What is new since run 3.** The demonstration build is finished: all 21 build stories (STORY-000,
STORY-900, Foundation 001–004 and 013, Release 2 005–012 and 014–019) were verified by the Colaberry
portal on 10 Dec 2026. The workspace (https://obianams04.github.io/debtbook-debt-management/app/) is a
working prototype on sample data. It is not a deployed product, not the proposed platform (N-01) and not
connected to any TxDOT system. This run asks whether the draft uses that evidence honestly and well.

**Inputs read:** RFO Section 3, 10–14, Solicitation T&Cs I.03, II.02, II.05, III.01–III.07, VII.02–VII.03,
SOW 1–9 in full (lines 1417–1822), IRSR 2–6 (including 4.11, 4.12 and Section 5 and 6 definitions);
draft-v1 README and Sections 1–10; NEEDS.md; P1-ORIENTATION.md; P6-HUMAN-QA.md; the build script and
package/draft-v1/manifest.json; docs/STORIES.md and the headers of app/core/*.mjs (what each story really
does). Every quotation of 12 characters or more in the ten sections was matched against the RFO by
script; the only misses were page-break artifacts in the RFO text copy, and the three demo quotations in
Section 10 were matched against demo/demo-spec.json. The demo, workspace and data-model URLs answer
HTTP 200.

**Gate (unchanged):** weighted ≥ 95, no check < 85, no fatal finding, no open gap.
Weights: coverage 25, evaluator 25, proof 15, clarity 15, format 10, fact 10.
Package score = the mean of the ten documents on each check, then weighted (run 3 used its own
package judgement, so the package figures of the two runs are not directly comparable).

## Verdict (run 4, before fixes)

**FAIL. No document passes; the package scores 71.75.** No fatal finding: no invented price, date, name,
reference, certification or signature, no § sign outside RFO quotations, and nothing says the demo is in
production. The draft has not caught up with the finished prototype: Section 5 cites the sample-data
demo at three points only, and Section 10 still says "no AI model runs in the demo" without saying what
the prototype actually does in its place. Section 10 also misses one class of AI the RFO asks about (AI
used by our own people in delivering the Work).

| # | Document | Cov | Eval | Proof | Clar | Fmt | Fact | Run 4 | Pass | Main reason |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Execution of Response | 60 | 65 | 80 | 87 | 60 | 93 | **71.60** | FAIL | Form 3-02 unread (N-17); EIN, name, address (N-14); signature (N-15) |
| 2 | Preferences Schedule | 45 | 62 | 70 | 86 | 60 | 92 | **65.35** | FAIL | Preference facts (N-18) |
| 3 | Price Schedule | 35 | 60 | 80 | 85 | 55 | 93 | **63.30** | FAIL | Prices not entered (N-19) |
| 4 | Child Support Obligation Schedule | 45 | 62 | 70 | 86 | 60 | 92 | **65.35** | FAIL | Form 4-05 unread (N-25); owner details (N-16) |
| 5 | Approach to Work (80 pts) | 78 | 72 | 66 | 84 | 80 | 92 | **77.20** | FAIL | Platform (N-01), references (N-29), staff (N-02); finished prototype not used as evidence; small SOW 1, 4.4 and IRSR 4.12(b) gaps |
| 6 | Assumptions Schedule | 86 | 80 | 80 | 90 | 82 | 95 | **84.70** | FAIL | A8 approval (N-28); training mode (N-08) |
| 7 | Exceptions Schedule | 85 | 82 | 80 | 90 | 82 | 94 | **84.85** | FAIL | Exceptions decision (N-13) |
| 8 | Delivery Method Schedule | 45 | 58 | 55 | 85 | 50 | 90 | **60.75** | FAIL | Line items from form 8-08 (N-20) |
| 9 | Addenda | 42 | 60 | 75 | 86 | 60 | 90 | **64.65** | FAIL | Addendum 1 unread and unsigned (N-21) |
| 10 | AI Explanation | 78 | 78 | 72 | 84 | 80 | 90 | **79.40** | FAIL | AI used in delivery not covered (new N-31); prototype's AI stand-ins not described (new N-32); N-10, N-11 |
| — | **Package** | 60 | 68 | 73 | 86 | 67 | 92 | **71.75** | **FAIL** | All of the above; pass/fail N-22 open |

Weighted = 0.25 coverage + 0.25 evaluator + 0.15 proof + 0.15 clarity + 0.10 format + 0.10 fact.

## Top five deductions by points

| Rank | Deduction | Weighted points lost | Class |
|---|---|---|---|
| 1 | Section 3: no unit prices on form 5-04 (line 287) | about 27 in Section 3 (the whole 20 price points) | (b) N-19 |
| 2 | Section 8: line items and "Requirement Category" values not from form 8-08 (line 325) | about 25 in Section 8 | (b) N-20 |
| 3 | Section 9: Addendum 1 not read or signed (line 328) | about 23 in Section 9 | (b) N-21 |
| 4 | Section 1: form 3-02 unread, unsigned, no EIN (lines 718, 730) | about 22 in Section 1 | (b) N-14, N-15, N-17 |
| 5 | Section 5: platform not named (SOW 1.1 line 1431; SOW 1.6.7 line 1534; Solicitation T&Cs II.02 line 660) | about 12 in Section 5, the 80-point section | (b) N-01 |

N-22 (CPA vendor performance rating A, B or C, line 383) is pass/fail and is not scored as points.

## Deductions, section by section

### (a) Fixable by writing now, without human input

| ID | Section | Check, points | Finding | RFO line |
|---|---|---|---|---|
| B-01 | 5 | Proof −6, Evaluator −2 | The finished prototype is not used. Section 5 cites the sample-data demo for 1.6.7, 1.6.8 and 1.6.10 only. SOW 1.6.2, 1.6.4, 1.6.5, 1.6.6, 1.6.9, 1.7.2, 1.7.5, 1.7.7 and 1.7.9 describe an approach with nothing to show it works, although a story in the prototype now shows each one on sample data (STORY-004, 006, 007, 010, 012, 014, 015, 016, 017, 018, 019). | 1502–1563, 1569–1658 |
| B-02 | 5 | Clarity −2, Fact −1 | "What our demo proves" names only the one-day demo, and the draft README still describes the "R0 workspace" (Release 0), out of date since Release 2 was verified on 10 Dec. The reader cannot tell the clickable demo from the working prototype. | — |
| B-03 | 5 | Coverage −1 | SOW 1's last sentence, "All services must be executed in alignment with the technical, security, and performance requirements outlined in this Statement of Work", is not answered. | 1427–1429 (line 1428) |
| B-04 | 5 | Coverage −0.5 | SOW 4.4 (FLSA) and 4.7 (TxDOT) are covered only by "We accept the definitions in SOW 4.1–4.7"; 4.4 sets a law our staffing follows. | 1713, 1719 |
| B-05 | 5 | Coverage −0.5 | IRSR 4.12 row cites only (a) computer equipment; 4.12(b) (covered television equipment, Health and Safety Code Chapter 361, Subchapter Z) is not mentioned. | 2197–2207 |
| B-06 | 5 | Clarity −1 | SOW 1.7 says every acceptance check is "run with TxDOT in the pilot"; 1.7.6 (final go-live approval) cannot be run in the pilot. | 1569, 1619 |
| B-07 | 10 | Coverage −4 | RFO Section 13, Section 10 asks for "all Artificial Intelligence, whether proprietary or publicly available, that Respondent may use in the delivery of the Work", and IRSR 5.1 binds all Contractor-Related Entities. Section 10 covers only a product feature. It says nothing about AI tools our own people may use to deliver the Work (for example, to draft documentation, training material or configuration scripts). Whether we do is a decision (new N-31); the document must at least ask the question and hold the answer. | 331–333, 2212 |
| B-08 | 10 | Fact −3, Proof −3 | "In our demo the rating is sample data; no AI model runs in the demo" is true but now incomplete. The prototype computes the rating with a transparent rules-based stand-in (STORY-002): each rule shows its points and reason, missing inputs raise an alert naming them, and every run is logged with user and time; the rating waits for a person to accept or override it. Points v, ix and xi can cite this. | 343–358 |
| B-09 | 10 | Clarity −2, Evaluator −2 | The prototype also models AI-assisted forecasting (STORY-009, 011) and an AI scoring aid (STORY-008) as rules-based stand-ins, while Section 10 lists one AI function. A reader who sees the demo will ask whether these are offered. Whether they are is a decision (new N-32); the document should say what the prototype does (deterministic arithmetic, no AI service) and hold the decision. | 331 |
| B-10 | 10 | Format −1 | Point x says the function is "switched on for production use". The draft's own wording rule keeps "production" off anything we have built; "live use after go-live" says the same thing without the risk of being misread. | — |

Weighted effect of all (a) items: about 2.7 points in Section 5 and 2.8 in Section 10. They do not
change any pass or fail.

### (b) Blocked on a human answer

| Need | Section | What is lost | RFO line |
|---|---|---|---|
| N-01 | 5, 10 | Platform and bid structure; SOW 1.1 "purpose-built", 1.6.7 "primary commercial offering", II.02 brand identification. **Bid-critical.** Coverage −8, evaluator −12, proof −10 in Section 5. | 1431, 1534, 660 |
| N-02 | 5 | Named people for five roles (II.05 "competent, knowledgeable, and experienced"). | 677 |
| N-03 | 5 | Weeks per phase. | 1445 |
| N-04 | 5, 8 | Delivery, login, hosting in the contiguous US (IRSR 3.7). | 1458, 1911 |
| N-05, N-06 | 5, 8 | Warranty text; SLA figures (also 1.7.4). | 1464, 1599 |
| N-07 | 5 | GASB outputs and function names of the proposed platform. | 1553, 1558 |
| N-08 | 5, 6 | Training sessions and mode. | 1665–1678 |
| N-09 | 5 | SOC 1 and SOC 2 Type 2; TX-RAMP status. | 1995, 2137 |
| N-10, N-11 | 10 | Who provides the AI, model provider, processing location; TxDOT classification. | 337–364 |
| N-13 | 7 | Exceptions: none, or specific ones. | 309–323 |
| N-14, N-15, N-17 | 1 | EIN, firm name and address; authorized signature; form 3-02 fields. | 718–731 |
| N-16, N-25 | 1, 4 | Form 4-05 fields; owner details on the form only. | 291 |
| N-18 | 2 | Preference facts. | 777–781 |
| N-19 | 3 | Price Schedule. | 287 |
| N-20 | 8 | Line items from form 8-08. | 325 |
| N-21 | 9 | Addendum 1 read, signed, due date confirmed. | 328, 625 |
| N-22 | package | CPA vendor performance rating A, B or C. **Pass/fail.** | 383 |
| N-23 | package | Stand-alone certifications and HUB plan. | (P1) |
| N-26 | 5 | Enhanced maintenance and support plans. | 1479 |
| N-27 | 10 | Contractor AI policy and NIST AI RMF practice. | 2226, 2241 |
| N-28 | 6 | Keep, soften or drop A8. | 234 |
| N-29 | 5 | Experience and references. Proof −8, evaluator −4. | 426, 1534 |
| N-30 | package | Confidential or proprietary marking (III.05). | 788 |
| **N-31 (new)** | 10 | **AI used in delivering the Work.** Do Colaberry staff or subcontractors use AI tools (for example, AI assistants to draft documentation, training material or configuration scripts) in delivering the Work? Each one must be listed and explained under points i–xii, or Section 10 says none is used. | 331–333, 2212 |
| **N-32 (new)** | 10 | **AI scope of the offer.** The prototype models AI-assisted forecasting (STORY-009, 011) and an AI scoring aid (STORY-008) besides the risk rating, all as rules-based stand-ins. Decide whether any of these is offered; each one offered must be added to Section 10. | 331 |
| — | 1, 2, 3, 4, 6, 7, 8 | Transfer onto TxDOT's original forms "without alteration" (RFO Section 3). | 71 |

## What the prototype can and cannot prove

It can show **how** we work: the reminder and overdue path for continuing disclosure (STORY-018), GASB
reporting support built from the amortization schedules (STORY-015), the audit pack and change register
(STORY-014), the AI rating held for a person (STORY-002), version-controlled documentation (STORY-017),
role-tailored training with a knowledge check (STORY-012), approved updates with rollback and support
escalation (STORY-016). It cannot show that the **proposed platform** does these things (N-01, N-07), that
we have done them for a public issuer (N-29), or anything about TxDOT's own systems, which it simulates
(STORY-004). Proof therefore stays below 85 in Section 5 until N-01, N-09 and N-29 are answered.

## After judging: the (a) fixes applied (commit 00d96b6), then run 4b

The same reviewer applied every (a) item and nothing else. No fact, figure, name, certification, price,
reference, date or platform was added; anything needing one stays a placeholder. Prototype evidence is
worded as "demonstrated in a working prototype on sample data" with its story id, and each claim was
checked against the story's code (app/core/*.mjs) before it was written. One claim was dropped on that
check: the prototype marks each AI rating "awaiting review" but does not yet record the accept or override
decision, so Section 10 says only what it does.

| ID | Where | Change |
|---|---|---|
| B-01 | Section 5, opening; SOW 1.6.7–1.6.10 | New table mapping SOW 1.1, 1.6.2–1.6.10, 1.7.2, 1.7.5, 1.7.7–1.7.10 and IRSR 4.9 to the story that shows each on sample data, followed by what the prototype does not prove (N-01, N-07, N-29). Prototype evidence added under 1.6.7 (STORY-019, 010), 1.6.8 (STORY-018: 30, 7 and 1 day reminders, overdue, retries, gap-naming history), 1.6.9 (STORY-015, 014: fiscal-year schedules, GASB reporting support, audit pack; "not an auditor's opinion") and 1.6.10 (STORY-009, 011: projections reconcile to the cent; no AI service) |
| B-02 | Section 5, opening; draft README | The connected demo (STORY-900) and the working prototype are described separately; both sample data only, not deployed, not the proposed platform, not connected to TxDOT. README no longer calls it the "R0 workspace" |
| B-03 | Section 5, SOW 1 | The last sentence of SOW 1 quoted and answered |
| B-04 | Section 5, SOW 4 | 4.4 FLSA and 4.7 addressed |
| B-05 | Section 5, IRSR table | 4.12(b), Chapter 361, Subchapter Z, added |
| B-06 | Section 5, SOW 1.7 | 1.7.6 is TxDOT's approval at go-live; the others run in the pilot; the RFO's 1.7.n.1 sub-clause numbering noted |
| B-07 | Section 10 | New paragraph "AI used by our people in delivering the Work" citing RFO Section 13, Section 10 and IRSR 5.1, with [PLACEHOLDER: N-31] |
| B-08 | Section 10, intro and points v, ix, xi; closing note | What the prototype does in place of an AI model (rules-based stand-in, STORY-002) and how it shows human review, reasons per rule and named alerts for missing data |
| B-09 | Section 10, intro | Forecasting arithmetic (STORY-009, 011) is deterministic, no AI; the scoring aid (STORY-008) named; [PLACEHOLDER: N-32] for the offer decision |
| B-10 | Section 10, point x | "live use after go-live" |
| — | NEEDS.md | N-31 and N-32 added |

Package rebuilt (commit abc2442): "Compliance matrix: 83 rows · 56 addressed · 27 placeholder · 0
missing". Placeholders: Section 5 23 (unchanged), Section 10 7 (was 5). Open in NEEDS.md with no
placeholder: N-22, N-23, N-24, N-27, N-30.

### Run 4b scores (after the fixes)

| # | Document | Run 3 | Run 4 | Run 4b | Change | Checks changed (4 → 4b) | Pass |
|---|---|---|---|---|---|---|---|
| 1 | Execution of Response | 71.35 | 71.60 | 71.60 | 0 | none | FAIL |
| 2 | Preferences Schedule | 64.80 | 65.35 | 65.35 | 0 | none | FAIL |
| 3 | Price Schedule | 63.05 | 63.30 | 63.30 | 0 | none | FAIL |
| 4 | Child Support Obligation Schedule | 65.35 | 65.35 | 65.35 | 0 | none | FAIL |
| 5 | Approach to Work | 76.60 | 77.20 | **79.95** | +2.75 | Cov 78→80, Eval 72→75, Proof 66→72, Clar 84→86, Fmt 80→81, Fact 92→94 | FAIL |
| 6 | Assumptions Schedule | 84.50 | 84.70 | 84.70 | 0 | none | FAIL |
| 7 | Exceptions Schedule | 84.85 | 84.85 | 84.85 | 0 | none | FAIL |
| 8 | Delivery Method Schedule | 60.75 | 60.75 | 60.75 | 0 | none | FAIL |
| 9 | Addenda | 63.15 | 64.65 | 64.65 | 0 | none | FAIL |
| 10 | AI Explanation | 82.05 | 79.40 | **82.20** | +2.80 | Cov 78→81, Eval 78→80, Proof 72→77, Clar 84→86, Fmt 80→81, Fact 90→94 | FAIL |
| — | **Package** | 72.30 | 71.75 | **72.15** | +0.40 | Proof 73→74, Clar 86→87, Fact 92→93 | **FAIL** |

Run 3 figures are run 3's own; its package figure used a different method. Section 10 scored lower in run
4 than in run 3 because run 4 found the "AI used in delivering the Work" gap (B-07, now N-31).

**Why nothing passes.** Every remaining deduction is behind a person. Section 5's proof stays at 72
because the prototype shows our method, not the proposed platform: only N-01 (platform), N-09 (SOC and
TX-RAMP) and N-29 (references) lift it above 85. Sections 1–4, 8 and 9 are TxDOT forms that are only
complete once the forms are read, filled and signed.

### What remains blocked, by owner

| Owner | Needs | What it unblocks |
|---|---|---|
| **Ali** | N-01 (**bid-critical**: platform and prime or partner), N-22 (**pass/fail**: CPA rating A, B or C), N-02, N-08, N-11, N-13, N-14, N-15, N-16, N-18, N-21, N-23, N-24, N-27, N-28, N-29, N-30, N-31, N-32 | Section 5 opening, 1.1 and 1.6.7; Sections 1, 2, 4, 6, 7, 9; Section 10 scope; the pass/fail gate |
| **Ali and Kes** | N-19 (Price Schedule, never in this repository) | Section 3, the 20 price points |
| **Sharath** (from the publisher once N-01 is decided) | N-03, N-04, N-05, N-06, N-07, N-09, N-10, N-17, N-20, N-25, N-26; N-29 and N-32 for the publisher's part | Section 5 SOW 1.2–1.5, 1.6.9, 1.6.10, IRSR 3.7, 4.5, 4.10; Sections 1, 4, 8, 10 |
| **A person at submission** | transfer onto TxDOT's original forms "without alteration" (RFO Section 3); P6 human QA; go/no-go | Every TxDOT form; the gold gate |
