# P5 · Independent judge, run 3: six checks on draft v1

Story: STORY-P5, "Review gates, the six checks". Judged 2026-12-10 against commit 229c3c2.
Machine-readable copy: [P5-judge-run-3.json](P5-judge-run-3.json). Earlier runs:
[run 1](P5-judge-run-1.md), [run 2](P5-judge-run-2.md).

**Who judged.** Run 3 is by a reviewer that did not write or revise the draft. It took only the method
from run 2 (the six checks, the weights and the gate) and did not look at run 2's scores before scoring.
Every deduction cites the RFO line it rests on (line numbers in
docs/solicitation/RFO-601440000054425.md). No credit is given for anything behind a placeholder.
The scores below are for the draft as found. The fixes this reviewer then applied are listed at the end
and were made in a separate commit.

**Inputs read:** the RFO in full where it bears on the Response (Section 2, 3, 5, 10–14, Solicitation
T&Cs I.03, II.02–II.05, III.01–III.07, IV.02, VII.02–VII.03, SOW 1–9, IRSR 1–5, the Artificial
Intelligence attachment, Contract T&Cs III.10–III.11); draft-v1 README and Sections 1–10; NEEDS.md;
P1-ORIENTATION.md; package/draft-v1 (manifest.json, compliance-matrix.html). Every quotation of 12
characters or more in the ten sections was matched against the RFO by script; the demo and data-model
URLs were checked live (HTTP 200).

**Gate (unchanged):** weighted ≥ 95, no check < 85, no fatal finding, no open gap.
Weights: coverage 25, evaluator 25, proof 15, clarity 15, format 10, fact 10.

## Verdict

**FAIL. No document passes, and the package scores 72.3.** No fatal finding: no invented price,
date, name, reference, certification or signature, and nothing says the demo is in production. The
draft is honest and well cited. What holds it down is, first, the human inputs (the platform, the
price, the forms, the signatures) and, second, a handful of smaller gaps the drafter can close now
(listed under (a)).

| # | Document | Cov | Eval | Proof | Clar | Fmt | Fact | Run 3 | Pass | Main reason |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Execution of Response | 60 | 65 | 80 | 86 | 60 | 92 | **71.35** | FAIL | Form 3-02 unread (N-17); EIN, name, address (N-14); signature (N-15) |
| 2 | Preferences Schedule | 45 | 62 | 70 | 85 | 60 | 88 | **64.80** | FAIL | Preference facts (N-18); a quotation altered |
| 3 | Price Schedule | 35 | 60 | 80 | 84 | 55 | 92 | **63.05** | FAIL | Prices not entered (N-19) |
| 4 | Child Support Obligation Schedule | 45 | 62 | 70 | 86 | 60 | 92 | **65.35** | FAIL | Form 4-05 unread (N-25); owner details (N-16) |
| 5 | Approach to Work (80 pts) | 76 | 70 | 68 | 84 | 80 | 93 | **76.60** | FAIL | Platform unnamed (N-01); no experience or references (new N-29); staff (N-02); publisher facts; SOW 1.6.6 thin |
| 6 | Assumptions Schedule | 86 | 80 | 80 | 90 | 80 | 95 | **84.50** | FAIL | A8 approval (N-28) not marked in the document; training mode (N-08) |
| 7 | Exceptions Schedule | 85 | 82 | 80 | 90 | 82 | 94 | **84.85** | FAIL | Exceptions decision (N-13) |
| 8 | Delivery Method Schedule | 45 | 58 | 55 | 85 | 50 | 90 | **60.75** | FAIL | Line items from form 8-08 (N-20) |
| 9 | Addenda | 40 | 58 | 75 | 84 | 60 | 88 | **63.15** | FAIL | Addendum 1 unread and unsigned (N-21); due date not reconciled |
| 10 | AI Explanation | 84 | 80 | 74 | 85 | 80 | 92 | **82.05** | FAIL | Who provides the AI (N-10); classification (N-11); point viii indirect |
| — | **Package** | 66 | 67 | 70 | 85 | 66 | 92 | **72.30** | **FAIL** | All of the above; pass/fail N-22 not shown in the manifest |

Weighted = 0.25 coverage + 0.25 evaluator + 0.15 proof + 0.15 clarity + 0.10 format + 0.10 fact.

## Top five deductions by points

| Rank | Deduction | Weighted points lost | Class |
|---|---|---|---|
| 1 | Section 3: no unit prices on form 5-04 (RFO line 287: "completed Price Schedule with its proposed unit prices for each line item") | about 27 in Section 3; Section 3 is the whole 20 price points | (b) N-19 |
| 2 | Section 8: line items and "Requirement Category" values not taken from form 8-08 (RFO line 325) | about 25 in Section 8 | (b) N-20 |
| 3 | Section 9: Addendum 1 not read or signed (RFO line 328: "signed copy of each Addendum") | about 24 in Section 9 | (b) N-21 |
| 4 | Section 1: form 3-02 unread, unsigned, no EIN (RFO line 718: "Failure to sign the Execution of Response will disqualify the Response"; line 730 EIN) | about 22 in Section 1 | (b) N-14, N-15, N-17 |
| 5 | Section 5: platform not named (SOW 1.1 line 1431 "purpose-built"; SOW 1.6.7 line 1534 "primary commercial offering"; Solicitation T&Cs II.02 line 660 "must include the manufacturer, brand or trade name") | about 12 in Section 5, the 80-point section | (b) N-01 |

The pass/fail gate N-22 (RFO line 383, CPA vendor performance rating A, B or C) is not scored as points
because, if it is not met, nothing else counts.

## Deductions, section by section

### (a) Fixable by writing now, without human input

| ID | Section | Check, points | Finding | RFO line |
|---|---|---|---|---|
| A-01 | 5 | Coverage −3 | SOW 1.6.6 asks for "issue resolution, and monitoring, consistent with Section 1.4 and TxDOT debt portfolio management operational needs". The draft only says "See SOW 1.4 and 1.5", and neither describes how issues are logged and resolved or how the platform is monitored. | 1524–1530 |
| A-02 | 5 | Coverage −2 | SOW 1.2 requires a product "piloted, tested and is fully functional". The plan in SOW 1.2 stops at Pilot; the Go-live and Support phases named under SOW 1 are never described (ATO, CAB, 1.7.6 written confirmation, cut-over, hand-over to support). | 1445–1449, 1619, 1696 |
| A-03 | 5 | Coverage −2 | The IRSR table skips 4.6 (laws, including Texas Business and Commerce Code Chapter 552 on AI), 4.12 (Health and Safety Code, for computer equipment), and the 4.10 duty to make personnel available to discuss SOC reports. | 2011–2054, 2165, 2197 |
| A-04 | 5 | Evaluator −3 | The opening "delivery approach" is four bold slogans with no "how" and no SOW reference. Section 13 asks for a description that "must clearly demonstrate how". | 294–298 |
| A-05 | 5 | Evaluator −2 | The N-01 placeholder treats naming the platform as strategy only. Solicitation T&Cs II.02 makes it a requirement: "Respondent must include the manufacturer, brand or trade name, product number, and other identifying information for any product offered". | 660–661 |
| A-06 | 5 | Format −1 | SOW 3 quotation ends with a full stop that is not in the RFO. | 1690–1692 |
| A-07 | 2 | Fact −4 | The III.04 quotation replaces the section sign the RFO prints in its 34 TAC 20.306 citation with the word "Section", inside quotation marks. A quotation must be exact; quote around the citation instead. | 777 |
| A-08 | 3 | Fact −1 | SOW 1.5.2 NOTE quotation ends "Reference Pricing Schedule." with a full stop the RFO does not have. | 1479–1481 |
| A-09 | 7 | Fact −2 | RFO 11.2 quotation is cut at "submitted as Exceptions." and presented as a full sentence; the RFO continues "in the Response." | 248–250 |
| A-10 | 9 | Clarity −3, Fact −2 | Gives the ESBD due date 12/18/2026 without the RFO's own date, 12/15/2026 (Calendar of Events), and without Solicitation T&Cs I.03(a): a change "not included in an Addendum will have no legal effect". The reader cannot tell which date governs. | 527, 625–628 |
| A-11 | 10 | Clarity −2 | Point viii asks "if it is being transferred outside of TxDOT". The answer covers model providers but never says plainly that, the platform being SaaS (SOW 1), the data the AI uses sits in the platform's hosted environment outside TxDOT's own systems. | 358, 1419 |
| A-12 | 10 | Coverage −1 | SOW 3.1's Artificial Intelligence attachment requires a "Vendor Artificial Intelligence policy"; Section 10 names only the IRSR 5.2 "Contractor" policy and does not tie the two. | 2514 |
| A-13 | 6 | Format −2 | Row A8 waits on a human approval (N-28) but carries no placeholder, so the package manifest does not list N-28 as open. | 234 |
| A-14 | package | Format −3 | manifest.json "open_needs" is built from placeholders only, so it omits N-22 (the pass/fail rating), N-23, N-27 and N-28. A reader of the manifest would think the pass/fail gate is clear. | 383 |
| A-15 | 1 | Coverage −1 | Does not tie the form to RFO 12.1 ("one signed and dated Response") or Solicitation T&Cs III.07(a) (any alteration before the due date "must be initialed"). | 254, 832 |

Weighted effect of all (a) items together: about 1.5 to 2.5 points per affected section. They do not
change any pass or fail.

### (b) Blocked on a human answer

| Need | Section | What is lost | RFO line |
|---|---|---|---|
| N-01 | 5, 10 | Platform and bid structure. SOW 1.1 "purpose-built", 1.6.7 "primary commercial offering", II.02 brand identification and every 1.6.10 capability are unconfirmed. Coverage −8, evaluator −12, proof −10 in Section 5. **Bid-critical.** | 1431, 1534–1546, 660 |
| N-02 | 5 | Named people for five roles. Evaluator −3. | 679 (II.05) |
| N-03 | 5 | Weeks per phase. | 1445 |
| N-04 | 5, 8 | Delivery, login, hosting in the contiguous US (IRSR 3.7). | 1458–1462, 1911 |
| N-05, N-06 | 5, 8 | Warranty text; SLA figures (also 1.7.4 acceptance). | 1464–1466, 1599 |
| N-07 | 5 | GASB outputs and function names. | 1553, 1558 |
| N-08 | 5, 6 | Training sessions and mode. | 1665–1678 |
| N-09 | 5 | SOC 1 and SOC 2 Type 2, TX-RAMP status. | 1995, 2137 |
| N-10, N-11 | 10 | Who provides the AI, model provider, processing location; TxDOT classification. | 337–364, 1841 |
| N-13 | 7 | Exceptions: none, or specific ones. | 309–323 |
| N-14, N-15, N-17 | 1 | EIN, firm name and address; authorized signature; form 3-02 fields. | 718–731 |
| N-16, N-25 | 1, 4 | Form 4-05 fields; owner details on the form only. | 291 |
| N-18 | 2 | Preference facts. | 777–781 |
| N-19 | 3 | Price Schedule. | 287 |
| N-20 | 8 | Line items from form 8-08. | 325 |
| N-21 | 9 | Addendum 1 read, signed, due date confirmed. | 328, 625 |
| N-22 | package | CPA vendor performance rating A, B or C. **Pass/fail.** | 383 |
| N-23 | package | Stand-alone certifications and HUB plan. | (P1) |
| N-27 | 10 | Contractor AI policy and NIST AI RMF practice exist, or who writes them. | 2226, 2241 |
| N-28 | 6 | Keep, soften or drop A8 (TxDOT "will reject any Response which contains Assumptions that materially change the Solicitation"). | 234 |
| **N-29 (new)** | 5 | **Experience and references.** Section 5 gives no evidence that Colaberry or the platform publisher has delivered debt-management software to public-sector issuers. SOW 1.6.7 asks for a vendor whose primary commercial offering includes municipal debt administration, and TxDOT may check references at any time (RFO 14.3.2). Only a sample-data demo stands as proof. Proof −8, evaluator −4. | 426, 1534 |
| **N-30 (new)** | package | **Confidential or proprietary marking.** Solicitation T&Cs III.05: "Respondent must clearly identify in the Response any confidential or proprietary information." Decide whether anything (for example publisher SOC details) is marked. Coverage −1. | 788 |
| — | 1, 2, 3, 4, 6, 7, 8 | Transfer onto TxDOT's original forms "without alteration" (RFO Section 3). | 71 |

## Estimated scores once (b) is closed

If every need is answered as expected and the forms are transferred, Section 5 reaches about 88–90 and
Section 10 about 90. Proof is the check that stays below 85 longest: the only evidence today is a
sample-data demo. Named platform documentation, SOC reports and references (N-01, N-09, N-29) are what
lift it.

## After judging: the (a) fixes applied (separate commit 87de027)

The same reviewer then applied every (a) item and nothing else. No fact, figure, name, certification,
price, reference or signature was added; anything needing one stays a placeholder.

| ID | Where | Change |
|---|---|---|
| A-01 | Section 5, SOW 1.6 table | 1.6.6 row now says how issues are logged, prioritised with TxDOT, owned, timed against the SLA (N-06) and closed on TxDOT's confirmation; how monitoring is reported monthly; and how payment and disclosure dates shape releases and priorities |
| A-02 | Section 5, SOW 1.2 | Steps 5 Go-live (ATO, CAB, 1.7.6 written confirmation, cut-over) and 6 Support added; Assumption A8 cross-referenced |
| A-03 | Section 5, IRSR table | Rows for 4.6 and 4.12 added; 4.10 row now includes making people available to discuss the SOC reports |
| A-04 | Section 5, opening | Each of the four approach lines now says how, with its SOW references |
| A-05 | Section 5, opening | N-01 placeholder now cites Solicitation T&Cs II.02; new [PLACEHOLDER: N-29] for experience and references |
| A-06, A-07, A-08, A-09 | Sections 5, 2, 3, 7 | Quotations made exact (no added full stops; the 34 TAC citation sits outside the quotation; RFO 11.2 quoted to the end of its sentence) |
| A-10 | Section 9 | States the RFO due date (12/15/2026) beside the ESBD date (12/18/2026) and cites I.03(a) |
| A-11, A-12 | Section 10 | Point viii says plainly where the data is held; IRSR 5.2 policy tied to the SOW 3.1 attachment's "Vendor Artificial Intelligence policy" |
| A-13 | Section 6 | A8 carries [PLACEHOLDER: N-28] |
| A-14 | scripts/build-proposal-package.mjs | manifest.json gains open_needs_all and open_needs_without_placeholder, read from NEEDS.md, so N-22 (pass/fail) shows as open |
| A-15 | Section 1 | RFO 12.1 (signed and dated) and III.07(a) (alterations initialed) added |
| — | NEEDS.md | N-29 and N-30 added; draft README notes run 3 and no longer uses the words "in production" about the demo |

Package rebuilt: "Compliance matrix: 83 rows · 56 addressed · 27 placeholder · 0 missing". Open in
NEEDS.md with no placeholder: N-22, N-23, N-24, N-27, N-30.

Estimated effect (not a re-judgement): Section 5 about 79, Section 10 about 82.6, Section 9 about 63.8,
Section 7 about 85.1, Section 6 about 84.7, Section 2 about 65.2, package about 73. Every document still
fails, now only on the (b) needs.
