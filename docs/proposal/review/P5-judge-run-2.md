# P5 · Judge, run 2: six checks on revised draft v1

Story: STORY-P5, "Review gates, the six checks". Judged 2026-12-09 after the revision commits 4a4520b and
6017501. Machine-readable copy: [P5-judge-run-2.json](P5-judge-run-2.json). Run 1:
[P5-judge-run-1.md](P5-judge-run-1.md).

**Who judged.** The same agent that made the revision ran this check, so it is not fully independent. To
offset that, it scored as an outsider against the RFO text only, checked every quotation in the drafts
against the RFO and the demo by script, and gave no credit for anything still behind a placeholder. A run 3
by a separate reviewer, after the human inputs arrive, is still recommended.

**Inputs read:** RFO-601440000054425.md (Section 3, Section 5, Section 10–Section 14, Solicitation T&Cs II–IV and VII, SOW 1–9, IRSR
Section 1–Section 5 and Defined Terms, the AI attachment, Contract T&Cs III.10–III.11); draft-v1 README and 01–10;
NEEDS.md; P1-ORIENTATION.md; demo/demo-spec.json; the rebuilt package (manifest, compliance matrix,
Section 5 preview).

**Gate (unchanged):** weighted ≥ 95, no check < 85, no fatal finding, no open gap.
Weights: coverage 25, evaluator 25, proof 15, clarity 15, format 10, fact 10.

## Verdict

**Still no document passes, and the package fails (weighted 73.4, up from 61.5).** The reason has changed.
In run 1, Sections 1, 3, 4, 5, 6, 8 and 10 failed on quality the drafter could fix. In run 2, every
document fails mainly because of open human inputs (placeholders, signatures, TxDOT's original forms).
No fatal finding: no price figure, no invented date, reference, past performance or personnel name.

| # | Document | Cov | Eval | Proof | Clar | Fmt | Fact | Run 2 | Run 1 | Pass | Why it still fails |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Execution of Response | 65 | 70 | 80 | 85 | 60 | 90 | **73.5** | 62.8 | FAIL | Form 3-02 unread (N-17); EIN, name, address (N-14); signature (N-15) |
| 2 | Preferences Schedule | 45 | 65 | 70 | 85 | 60 | 92 | **66.0** | 59.5 | FAIL | Preference facts (N-18); must go on form 2-03 |
| 3 | Price Schedule | 35 | 60 | 80 | 85 | 55 | 92 | **63.2** | 53.5 | FAIL | Prices by the pricing owners only (N-19) |
| 4 | Child Support Obligation Schedule | 45 | 65 | 70 | 85 | 60 | 92 | **66.0** | 57.3 | FAIL | Form 4-05 unread (N-25); owner details on the form only (N-16) |
| 5 | Approach to Work (80 pts) | 78 | 72 | 70 | 85 | 80 | 93 | **78.1** | 62.2 | FAIL | Platform unnamed (N-01, bid-critical); staff names (N-02); publisher facts (N-03 to N-07, N-09, N-26) |
| 6 | Assumptions Schedule | 88 | 82 | 80 | 90 | 80 | 95 | **85.5** | 77.2 | FAIL | Training mode (N-08); A8 needs a human decision (N-28) |
| 7 | Exceptions Schedule | 85 | 82 | 80 | 90 | 82 | 97 | **85.2** | 82.2 | FAIL | Exceptions decision (N-13) |
| 8 | Delivery Method Schedule | 45 | 60 | 55 | 85 | 50 | 90 | **61.3** | 55.5 | FAIL | Line items from form 8-08 (N-20); delivery facts (N-04, N-06) |
| 9 | Addenda | 40 | 60 | 75 | 88 | 60 | 92 | **64.7** | 64.0 | FAIL | Addendum 1 unread and unsigned (N-21) |
| 10 | AI Explanation | 85 | 80 | 75 | 86 | 80 | 92 | **82.6** | 74.9 | FAIL | Who provides the AI, model provider, location (N-10); TxDOT classification (N-11) |
| — | **Package** | 68 | 68 | 70 | 86 | 68 | 92 | **73.4** | 61.5 | **FAIL** | All of the above; pass/fail N-22 |

Placeholders: 44 (run 1: 33). The rise is not a step back: the revision split broad gaps into specific ones
(for example one N-02 per delivery role, a separate N-25 for form 4-05) instead of stating unknown things as
fact.

## What run 1 asked for, and whether it is fixed

| Run 1 finding | Status in run 2 |
|---|---|
| REQ-112, REQ-137 cited but do not exist; REQ-008 miscited | **Fixed.** No REQ IDs remain in any draft. |
| Section 1 quotes signer text not found in the RFO | **Fixed.** Replaced by Solicitation T&Cs III.02(c), quoted exactly; form 3-02 wording is a marked placeholder (N-17). |
| 120-day validity cited as III.02(b) | **Fixed** in Section 3 and P1-ORIENTATION (III.01(b), line 701). P1's brands citation also corrected to II.02 (line 653). |
| Notification duty cited as VII.02 | **Fixed.** VII.03(a), quoted. VII.02 clause letters (f), (n), (z), (aa), (bb) added. |
| Section 5: SOW 4–9 missing | **Fixed.** SOW 4 (ATO, CAB, PM, POC), 5 (49 CFR Subtitle A Parts 1–99; CFR Part 200), 6, 7 (PDRSF, corrected invoices), 8 (liquidated damages and how lateness is avoided), 9 (Change Notice, contract manager's limits, 9.2.1–9.2.4), in SOW order. |
| Section 5: 1.1, 1.3, 1.4, 1.5.2 NOTE, 1.5.3, 1.6.3–1.6.5, 1.6.9, 1.6.10, SOW 2 | **Fixed.** 1.1 has one row per named outcome; 1.3 points to Section 8; 1.4 covers period, service levels and limitations; 1.5.3 uses the RFO's list word for word; 1.6.10 answers each of the eight capabilities; SOW 2 commits to "at no additional cost" with outcomes per audience and the level of support. |
| Section 5: IRSR items | **Fixed.** An IRSR table: 3.1 taxonomy, 3.3 continuity and DR, 3.7 contiguous US, 4.3 questionnaire, 4.4 certified training, 4.8 background checks, 4.9 ISA, 4.10 SOC, 4.11 VDI. |
| Section 5: project management and staffing | **Fixed** (roles, dated plan, status cadence, risk log); names are N-02. |
| Section 5: repo path an evaluator cannot open | **Fixed.** Public URL, checked live (HTTP 200). |
| Section 5: "raised on the morning it fell due" | **Fixed.** Now says what the demo shows: a second reminder the day before, then overdue after the Dec 8 due date passed. Checked against demo-spec.json. |
| Section 5: proof does not transfer to the platform | **Fixed.** States plainly that the demo is not the platform and which four behaviours will be shown at a Section 14.4 presentation. |
| Section 5: internal names in placeholders | **Fixed** in all ten section files; names stay in NEEDS.md and the README index. |
| Section 6: not comprehensive; A3 and A6 risky | **Fixed.** A6–A9 added (pilot group, login, ATO and CAB timing, training groups). A3 now says it does not change the Contract Term (RFO Section 5). The remote-demonstration row is removed (N-12 withdrawn). |
| Section 7: cite III.06(b), III.06(c), Section 11.2 | **Fixed**, each quoted. |
| Section 8: guessed rows | **Improved.** Labelled "Draft mapping, not form content" and cross-referenced to Section 5; still needs N-20. |
| Section 10: vii, viii, x, iv, IRSR Section 5, who provides the AI | **Fixed.** IRSR Section 2 categories with a proposed "at least Sensitive" handling; contiguous US and no model-provider transfer outside the approved environment; a go-live reliability gate; "proposed as optional"; an IRSR 5.1–5.7 table; who provides the rating is an explicit N-10 placeholder, and the demo is stated to run no AI model. |
| Section 3: pricing rules | **Fixed.** III.01(b), III.03(a)–(d), SOW 1.5.2 NOTE, 2, 6, 7, 8 and Contract T&Cs III.10, III.11 in one table. No figures. |
| Section 2: describes unread form | **Fixed.** Cites III.04, IV.02 and III.02(e) instead. |

Quotation check: every quotation of 12 characters or more in the ten section files was matched against the
RFO and the demo by script. Two slips were found and fixed before scoring (the SOW 6 and SOW 1.6.9 quotes).
The remaining unmatched strings are our own heading, the ESBD status text (from the ESBD, not the RFO), and
one quotation whose only difference is the RFO's curly quotes.

## Remaining issues

### A. Human input only (the drafter cannot close these)

| Need | What | Where | Owner |
|---|---|---|---|
| N-01 | **Bid strategy and platform** (bid-critical). Until named, SOW 1.1 "purpose-built" and 1.6.7 "primary commercial offering" cannot be scored, and every 1.6.10 capability row is unconfirmed. | Section 5, Section 10 | Ali |
| N-02 | Named people for the five delivery roles | Section 5 | Ali |
| N-03, N-04, N-05, N-06, N-07, N-09, N-26 | Publisher facts: timeline, delivery/login/hosting (must be contiguous US), warranty, SLA, GASB outputs and function names, SOC/TX-RAMP, enhanced plans | Section 5, Section 8 | Sharath (from the publisher) |
| N-08 | Training sessions, attendees, remote or on-site | Section 5, Section 6 | Ali |
| N-10, N-11 | Who provides the AI and where it runs; TxDOT's data classification | Section 10 | Sharath; Ali (ask TxDOT) |
| N-13 | Exceptions: none, or specific ones | Section 7 | Ali |
| N-14, N-15 | EIN, firm name and address; authorized signature | Section 1 | Ali |
| N-16, N-17, N-25 | Read forms 3-02 and 4-05; owner details, if asked, only on the form | Section 1, Section 4 | Sharath (forms); Ali (details) |
| N-18 | Preference facts | Section 2 | Ali |
| N-19 | Price Schedule | Section 3 | Ali and Kes |
| N-20 | Line items and allowed values from form 8-08 | Section 8 | Sharath |
| N-21 | Read, sign and confirm Addendum 1 | Section 9 | Ali |
| N-22 | CPA vendor performance rating A, B or C (**pass/fail**, RFO Section 14.1.2) | package | Ali |
| N-23 | Stand-alone certifications and HUB plan: include or not | package | Ali |
| N-27 | Contractor AI policy (IRSR 5.2) and NIST AI RMF practice: exists, or who writes it before award | Section 10 (readiness) | Ali |
| **N-28 (new)** | **Approve the Assumptions, especially A8.** A8 treats time taken by TxDOT's ATO and CAB reviews beyond the plan as outside the vendor's control under SOW 8. That protects us on liquidated damages, but TxDOT could read it as material (RFO Section 10.3). Keep, soften or drop. | Section 6 | Ali |
| — | Transfer Sections 1, 2, 3, 4, 6, 7, 8 onto TxDOT's original forms without alteration (RFO Section 3); go/no-go; submission on the Procurement Website | package | Ali, Sharath |

### B. Drafter-fixable, still open (minor)

1. **Compliance matrix stops at SOW 3.1.** scripts/build-proposal-package.mjs parses SOW items only "up to
   4. DEFINITIONS", so SOW 4–9 (now answered in Section 5) are not tracked in the matrix. Extend the parser.
2. **Section 5, first use of "IRSR"** is in the staffing block, before it is defined under SOW 3. Spell it
   out at first use.
3. **Section 10 x** leaves the agreement rate for TxDOT to set. That is a sound commitment, but an
   evaluator may prefer a proposed figure. Propose one only once Ali approves it (it is a commitment, not a
   fact).
4. **Submission-time clean-up** (after the go decision, not before): remove the RFO blockquotes or keep
   them as plain "Requirement" lines, the DRAFT banners, and Section 3's internal note.

### C. Estimated score once section A is closed

If every placeholder is answered as expected and the forms are transferred, Section 5 is estimated at
about 90 and Section 10 at about 92. Both would still sit below the 95 gate on proof, because the evidence is
a sample-data demo with no platform references. Named platform evidence (SOC reports, the publisher's
documentation, a Section 14.4 demonstration) is what moves proof above 85.
