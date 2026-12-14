# P5 · Independent judge, run 5: six checks on draft v1 (practice run)

Story: STORY-P5, "Review gates, the six checks". Judged 2026-12-13 against commit 44a4b02.
Machine-readable copy: [P5-judge-run-5.json](P5-judge-run-5.json). Earlier runs:
[run 1](P5-judge-run-1.md), [run 2](P5-judge-run-2.md), [run 3](P5-judge-run-3.md), [run 4](P5-judge-run-4.md).

**Who judged.** Run 5 is by a reviewer that did not write the draft. It took the method from run 4 (the six
checks, the weights, the gate and the package method) and read every document fresh; run 4's numbers were
not used as a starting point. No credit is given for anything behind a placeholder. The draft was not edited.
Line numbers are in docs/solicitation/RFO-601440000054425.md.

**What is new since run 4.** On 13 Dec 2026 Ali (the approver) made this pursuit a **practice run**: nothing
is submitted to TxDOT, because SOW 1.6.7 requires a vendor whose "primary commercial offering to include
municipal debt administration as a core function" (line 1543–1545), and Colaberry's is not. He answered the
six decisions "agree to all" (N-13, N-23, N-28, N-30, N-31, N-32), answered N-24 (do not send the P2 email),
set N-01 to the visible practice wording "a qualifying debt-administration SaaS partner (placeholder)", kept
N-22 as a practice placeholder, and the due date was taken from the ESBD listing (22 Dec 2026, 3:00 PM CT).
This run scores the draft **as a proposal document on its merits**. The practice-run decision does not close
any gap: an open placeholder is an open gap and counts against coverage and the gate.

**Inputs read:** RFO Sections 3, 5, 10–14 and the Calendar of Events; Solicitation T&Cs I.03, II.02, II.04,
II.05, III.01–III.07, VII.02–VII.03; SOW 1–9 in full (lines 1417–1822); IRSR 2–5 (including 3.7, 4.3, 4.5,
4.6, 4.10, 4.12 and Section 5); Contract T&Cs III.10–III.11; draft-v1 README and Sections 1–10; NEEDS.md,
DECISIONS-FOR-ALI.md, ANSWER-SHEET.md, P1-ORIENTATION.md (solicitation file list); package/draft-v1/manifest.json;
demo/demo-spec.json; app/core/analytics.mjs and training.mjs; command-center/data-model.json.

**Fact checks run.** Every quotation of 12 characters or more in the ten documents and the README was matched
against the RFO by script. The only misses were (a) page-break artifacts in the RFO text copy (Section 3's tax
and liquidated-damages quotes, Section 8's "Requirement Category" quote, the README's Section 13 quote; each
confirmed by reading lines 272, 326, 767–768, 1766–1772), (b) the four demo quotations in Section 10, all
found in demo/demo-spec.json, and (c) the practice placeholder wording and "No Exceptions", which are the
draft's own words. Citations checked by hand and correct: VII.02(f), (n), (z), (aa), (bb); III.02(c)–(e);
III.07(a); Contract T&Cs III.10 (travel) and III.11 (Price Adjustment); RFO Section 5 (Contract Term),
14.1.2, 14.2.3 Table 1 (80/20), 14.3.2, 14.3.3, 14.4; IRSR 4.3 (five business days), 4.5(2) TX-RAMP, 4.6 list,
4.10 (15 days), 4.12(a) Subchapter Y / 30 TAC Chapter 328 and 4.12(b) Subchapter Z; 1 TAC 219.11. The data
model has 16 entities, as Section 5 says. Form numbers (1-07, 2-03, 3-02, 4-05, 5-04, 6-06, 8-08) are not in
the RFO text; they come from the solicitation file list recorded in P1-ORIENTATION.md. The ESBD due date and
the addendum dates are sourced to the ESBD listing and cannot be checked against the repository; they are
stated as such, not as RFO facts. No § sign appears outside RFO quotations.

**Gate (unchanged):** weighted ≥ 95, no check < 85, no fatal finding, no open gap.
Weights: coverage 25, evaluator 25, proof 15, clarity 15, format 10, fact 10.
Package score = the mean of the ten documents on each check, then weighted (as run 4).

## Verdict (run 5)

**FAIL. No document passes; the package scores 73.26** (run 4b: 72.15). **No fatal finding**: no invented
price, date, name, reference, certification, signature or vendor; nothing says the demo or prototype is in
production or is the proposed platform. The gain comes almost entirely from Ali's decisions: Section 7 has no
placeholder left, Section 6 has one, and Section 10 now discloses AI used in delivering the Work. Section 5 is
slightly *lower* than run 4b because the response body now tells the evaluator, in SOW 1.6.7, that
Colaberry does not meet the vendor requirement.

| # | Document | Cov | Eval | Proof | Clar | Fmt | Fact | Run 5 | Run 4b | Pass | Main reason |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Execution of Response | 60 | 65 | 80 | 87 | 60 | 93 | **71.60** | 71.60 | FAIL | Form 3-02 unread (N-17); EIN, name, address (N-14); signature (N-15) |
| 2 | Preferences Schedule | 45 | 62 | 70 | 86 | 60 | 92 | **65.35** | 65.35 | FAIL | Preference facts (N-18) |
| 3 | Price Schedule | 35 | 60 | 80 | 85 | 55 | 93 | **63.30** | 63.30 | FAIL | No prices on form 5-04 (N-19) |
| 4 | Child Support Obligation Schedule | 45 | 62 | 70 | 86 | 60 | 92 | **65.35** | 65.35 | FAIL | Form 4-05 unread (N-25); owner details (N-16) |
| 5 | Approach to Work (80 pts) | 80 | 72 | 72 | 85 | 81 | 94 | **79.05** | 79.95 | FAIL | Platform is a practice placeholder (N-01); references (N-29); staff (N-02); 23 placeholders; SOW 1.6.7 self-disqualifying sentence |
| 6 | Assumptions Schedule | 90 | 86 | 82 | 91 | 84 | 95 | **87.85** | 84.70 | FAIL | A5 training mode (N-08); not yet on form 6-06 |
| 7 | Exceptions Schedule | 92 | 88 | 84 | 92 | 85 | 95 | **89.40** | 84.85 | FAIL | "No Exceptions" rests on publisher terms not yet seen (N-05); internal notes on the page |
| 8 | Delivery Method Schedule | 45 | 58 | 55 | 85 | 50 | 90 | **60.75** | 60.75 | FAIL | Line items are a working guess, not form 8-08 (N-20) |
| 9 | Addenda | 48 | 62 | 75 | 87 | 60 | 91 | **66.90** | 64.65 | FAIL | Addenda 1 and 2 unread and unsigned (N-21); due date now sourced |
| 10 | AI Explanation | 83 | 82 | 77 | 85 | 82 | 93 | **83.05** | 82.20 | FAIL | Points i–xii answered for the rating only, not for the disclosed writing assistants; N-10 (three placeholders), N-11, N-31 tool names, N-27 |
| — | **Package** | 62.3 | 69.7 | 74.5 | 86.9 | 67.7 | 92.8 | **73.26** | 72.15 | **FAIL** | All of the above; N-22 pass/fail still a practice placeholder |

Weighted = 0.25 coverage + 0.25 evaluator + 0.15 proof + 0.15 clarity + 0.10 format + 0.10 fact.

## Findings, document by document

**Sections 1–4, 8 (TxDOT forms).** Read fresh, they are unchanged since run 4 and the scores agree with
run 4 independently. Each is an honest, well-cited cover note for a form nobody has yet opened or filled.
They cannot score higher on writing: their coverage is the form itself. Section 3 correctly states the rules
(III.01(b) 120 days, III.03(a)–(d), SOW 6–8, III.11) and contains no price. Section 8's line items are
labelled "our working guess", which is honest but is not form content (format 50).

**Section 5 (Approach to Work, 80 points).** Strong structure: SOW 1–9 in SOW order, every 1.6 deliverable
and 1.7 check mapped, the IRSR table complete through 4.12(b) and Section 5, prototype evidence labelled
"on sample data" with story ids and a clear statement of what it does not prove. Deductions:
- **N-01 (bid-critical).** The platform is "a qualifying debt-administration SaaS partner (placeholder)"
  in the opening, 1.1, 1.6.7 and the presentation paragraph. An evaluator cannot score 1.1 "purpose-built",
  1.6.7 or II.02 brand identification (line 660). Coverage −8, evaluator −12, proof −10, as run 4.
- **New: the response body disqualifies itself.** SOW 1.6.7's placeholder now ends "Colaberry's own primary
  commercial offering does not, which is why this pursuit is a practice run." That is true and belongs in the
  record, but as written it sits inside the Approach to Work an evaluator scores. Evaluator −3 (W-05).
- **New: the AI rating is promised unconditionally in three places** (the Section 14.4 presentation item 4,
  the training outcome "accept or override an AI rating", the 1.6.10 bullet), while Section 10 now offers it
  "only if the platform has it" (N-32). Clarity −1, evaluator −1 (W-04).
- N-02, N-03, N-04, N-05, N-06, N-07, N-08, N-09, N-26, N-29 placeholders as in run 4 (23 markers in all).
- N-30 is now applied correctly in the IRSR 4.10 row (only publisher SOC details marked).

**Section 6 (Assumptions).** A8 now asks for no exemption from SOW 8 remedies, which removes the RFO 10.3
risk run 2 raised. Every row names the document, section name and number. Remaining gap: A5 carries
[PLACEHOLDER: N-08]. The approval line "Rows A1 to A9 approved by Ali, 13 Dec 2026" is internal and would
not go onto form 6-06 (format, W-07).

**Section 7 (Exceptions).** "No Exceptions" stated on the schedule as RFO Section 13, Section 7 requires,
with III.06(b)–(d) and 11.2 explained. No placeholder. Proof stays at 84 because the position depends on
publisher terms nobody has read (N-05); the draft says so honestly. The decision line and recheck note are
internal and not marked as such (format, W-07).

**Section 9 (Addenda).** Improved: the Response Due Date is now sourced (ESBD, 22 Dec 2026, 3:00 PM CT) with
the correct caution from I.03(a) that only an Addendum changes the Solicitation. It does not say what the
RFO's own date was (Calendar of Events, line 527: 12/15/2026, 3:00 p.m. CT), so a reader cannot see what
changed (W-06). Both addenda remain unread and unsigned (N-21).

**Section 10 (AI Explanation).** Improved: AI used by Colaberry's people in delivering the Work is now
disclosed (N-31), the offer is limited to the platform's AI (N-32), and the prototype's rules-based stand-ins
are described accurately. Deductions:
- **Points i–xii are answered only for the risk rating.** RFO Section 13, Section 10 (lines 331–358): "If
  any Artificial Intelligence will be used in connection with the Work, the AI Explanation must contain"
  points i–xii. The writing assistants are now disclosed but get four bullets, not i–xii (outputs, what they
  affect, use, optional or mandatory, Human-in-the-Loop, data types, classification, data handling, bias and
  hallucination controls, reliability, edge cases, systems used). Everything except the tool names (xii) can
  be written from Ali's answer. Coverage −3, evaluator −1 (W-01).
- **"AI we propose to use … At most one AI-assisted function"** reads as contradicting the writing-assistant
  paragraph below it, and the IRSR Section 5 table speaks only of "the AI function" and "the rating"
  (5.2–5.4, 5.6), so it is unclear whether those commitments cover the assistants. Clarity −1 (W-02).
- **Prototype overstatement (minor).** Point v says each prototype rating counts "only after a person accepts
  or overrides it". The prototype labels every rating advisory and "awaiting review" (app/core/analytics.mjs
  lines 14, 107) but has no accept or override step; run 4b had dropped this claim for that reason. Fact −1
  (W-03). Not fatal: the label is real and the gap is a missing feature, not an invented one.
- **Policy question to raise (not a writing fix).** N-31's answer says "no TxDOT confidential data" is
  entered into AI writing assistants. "Confidential" is one of four IRSR Section 2 categories; Sensitive and
  Regulated data are not covered by that wording, and IRSR 5.7 forbids TxDOT data being used to train any
  model. Whether the rule should read "no TxDOT data other than Public data" is Ali's decision; recommend it
  is added to NEEDS.md as a new need.
- Open: N-10 (three markers, including xii), N-11, N-31 tool names, N-27 (no marker; the policy is promised,
  not claimed).

## Fatal findings

**None.** Checked specifically: no vendor named for N-01; no price anywhere; no reference or past performance;
no signature or EIN; no CPA rating (N-22 stays "[PRACTICE PLACEHOLDER: N-22 CPA vendor performance rating]");
no certification claimed (SOC, TX-RAMP held as N-09); proposed phase weeks in SOW 1.2 are stated as a
proposal and flagged N-03; the demo and prototype are always "sample data", "not deployed", "not the proposed
platform", "not connected to TxDOT".

## Writing-only fixes a drafter can still make (no one's answer needed)

| ID | Where | Fix | Expected effect |
|---|---|---|---|
| W-01 | Section 10 | Add a second explanation, points i–xii, for the AI writing assistants disclosed under N-31: outputs (draft text only); recommends nothing, decides nothing; used to draft documentation, training material, configuration notes; optional; Human-in-the-Loop always (named reviewer approves before use); data types and classification (no TxDOT data beyond what Ali's rule allows); handling (no TxDOT data used for training, IRSR 5.7); bias and hallucination control (review against the configuration record and RFO); reliability (reviewer sign-off recorded); edge cases (anything uncertain goes to a person); xii stays [PLACEHOLDER: N-31 tool names] | Section 10 coverage +3, evaluator +1: about **+1.0** weighted (83.05 → ~84.0) |
| W-02 | Section 10 | Retitle "AI we propose to use" to "AI in the proposed platform" and say "at most one AI function in the platform"; make IRSR 5.1–5.7 rows name both the platform function and the writing assistants (5.6: neither interacts with the public) | Section 10 clarity +1, coverage +1: about **+0.4** |
| W-03 | Section 10, intro and point v | Say the prototype marks each rating advisory and "awaiting review" and does not yet record the accept or override step | Section 10 fact +1: about **+0.1** |
| W-04 | Section 5 | Make the AI rating conditional on N-10/N-32 wherever it is promised: presentation item (4), training outcome "accept or override an AI rating", the 1.6.10 "Where AI assists" bullet, the opening "Forecasts" bullet | Section 5 clarity +1, evaluator +1: about **+0.4** |
| W-05 | Section 5, SOW 1.6.7 | Move "Colaberry's own primary commercial offering does not, which is why this pursuit is a practice run" out of the response body to the README practice-run note (it is already there); keep [PLACEHOLDER: N-01] visible | Section 5 evaluator +3: about **+0.75** (79.05 → ~79.8; ~80.6 with W-04) |
| W-06 | Section 9 | State the RFO Calendar of Events date (12/15/2026, 3:00 p.m. Central Time, line 527) beside the ESBD date | Section 9 clarity +1, fact +1: about **+0.25** |
| W-07 | Sections 6 and 7 | Mark the approval and decision lines ("Rows A1 to A9 approved by Ali …", "Position … decided by Ali …", the recheck note) as "Internal note, removed before submission", as Section 3 already does | Format +2 in each: about **+0.2** each |

Together: about +3.3 weighted across Sections 5, 6, 7, 9 and 10, about **+0.33** on the package
(73.26 → ~73.6). **None of them changes a pass or fail.**

## What it would take to pass

Every document is held below the gate by an open need. Writing alone cannot pass any of them.

| # | Document | Run 5 | Open needs that block it | Also needed |
|---|---|---|---|---|
| 1 | Execution of Response | 71.60 | N-17 (form 3-02 read), N-14 (EIN, name, address), N-15 (signature), N-25 and N-16 (ownership fields, if asked) | Completed on form 3-02 without alteration |
| 2 | Preferences Schedule | 65.35 | N-18 | Completed on form 2-03 |
| 3 | Price Schedule | 63.30 | N-19 (Ali and Kes) | Completed on form 5-04 |
| 4 | Child Support Obligation Schedule | 65.35 | N-25, N-16 | Completed on form 4-05 |
| 5 | Approach to Work | 79.05 | **N-01** (bid-critical), N-29, N-02, N-03, N-04, N-05, N-06, N-07, N-08, N-09, N-26 | W-04, W-05 |
| 6 | Assumptions Schedule | 87.85 | N-08 | Rows on form 6-06; W-07 |
| 7 | Exceptions Schedule | 89.40 | N-05 (publisher terms read, "No Exceptions" confirmed) | Entered on form 1-07; W-07. **Closest to passing** |
| 8 | Delivery Method Schedule | 60.75 | N-20, N-04, N-06 | Completed on form 8-08 |
| 9 | Addenda | 66.90 | N-21 (Addenda 1 and 2 read and signed) | W-06 |
| 10 | AI Explanation | 83.05 | N-10, N-11, N-31 tool names, N-27; the new data-category question above | W-01, W-02, W-03 |
| — | Package | 73.26 | **N-22** (pass/fail, practice placeholder), every need above | Human go/no-go and P6 QA |

**Honest bottom line.** In this practice run the package **cannot reach the gate as designed**. Section 5 is
80 of the 100 points and cannot pass while N-01 is a placeholder, and N-01 cannot be filled truthfully
unless a real debt-administration publisher is named as prime or partner: Colaberry alone does not meet
SOW 1.6.7. N-22 (pass/fail) is a practice placeholder for the same reason. The realistic target for the
practice run is therefore Sections 6, 7 and 10 at or above 90 (Section 7 needs only N-05; Section 6 only
N-08; Section 10 needs W-01 to W-03 plus N-10, N-11 and the tool names), with Sections 1–4, 8 and 9 shown as
complete only on the original forms.
