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
