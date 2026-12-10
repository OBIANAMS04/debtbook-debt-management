# P5 · Independent judge, run 1: six checks on draft v1

Story: STORY-P5, "Review gates, the six checks". Judged 2026-12-09 by an independent subagent that did not
write the draft. Draft files were not edited. Machine-readable copy: [P5-judge-run-1.json](P5-judge-run-1.json).

**Inputs read:** RFO-601440000054425.md (Section 2, Section 3, Section 10–Section 14, Solicitation T&Cs III.01–III.06, VII.02–VII.03,
SOW 1–9, Information Resources and Security Requirements (IRSR) Section 1–Section 5, Contract T&Cs III.11); draft-v1
README and 01–10; NEEDS.md; P1-ORIENTATION.md; P2-CLIENT-CONTACT.md; demo/demo-spec.json;
command-center/data-model.json; docs/REQUIREMENTS.md.

**Gate:** weighted ≥ 95, no check < 85, no fatal finding, no open gap.
Weights: coverage 25, evaluator 25, proof 15, clarity 15, format 10, fact 10.

## Verdict

**No document passes. The package fails (weighted 61.5).** There are no fatal findings: no invented
price, date, past-performance claim or customer reference. Every document has open gaps (33 placeholders,
needs N-01 to N-21). Several documents also have quality problems that the drafter can fix now, without
waiting for anyone, listed under "Fixable now" below.

| # | Document | Cov | Eval | Proof | Clar | Fmt | Fact | Weighted | Pass | Why it fails |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Execution of Response | 55 | 60 | 70 | 80 | 55 | 60 | 62.8 | FAIL | Placeholders, plus fixable fact errors |
| 2 | Preferences Schedule | 40 | 60 | 60 | 80 | 60 | 75 | 59.5 | FAIL | Mainly placeholders (N-18) |
| 3 | Price Schedule | 30 | 50 | 70 | 80 | 55 | 55 | 53.5 | FAIL | Placeholder (N-19), plus fixable citation errors |
| 4 | Child Support Obligation Schedule | 40 | 60 | 50 | 85 | 60 | 60 | 57.3 | FAIL | Placeholder (N-16), plus a wrong citation |
| 5 | Approach to Work (80 pts) | 55 | 50 | 60 | 78 | 70 | 82 | 62.2 | FAIL | **Quality**: SOW 4–9 missing, many items only partly answered; plus placeholders |
| 6 | Assumptions Schedule | 70 | 75 | 70 | 88 | 80 | 92 | 77.2 | FAIL | Not comprehensive; 2 risky rows; placeholders |
| 7 | Exceptions Schedule | 80 | 80 | 75 | 88 | 82 | 95 | 82.2 | FAIL | Mainly placeholder (N-13) |
| 8 | Delivery Method Schedule | 40 | 55 | 50 | 78 | 45 | 80 | 55.5 | FAIL | Placeholders; rows not taken from form 8-08 |
| 9 | Addenda | 40 | 60 | 75 | 85 | 60 | 90 | 64.0 | FAIL | Placeholder (N-21) only |
| 10 | AI Explanation | 72 | 68 | 70 | 85 | 78 | 88 | 74.9 | FAIL | Placeholders, plus fixable gaps (vii, viii, x, IRSR Section 5) |
| — | **Package** | 55 | 52 | 62 | 80 | 62 | 72 | **61.5** | **FAIL** | All of the above |

### Placeholder-only failures and drafter-fixable failures

- **Fail only because human input is needed** (the text is sound; the gaps are facts, decisions or signatures):
  Section 2 (N-18), Section 7 (N-13), Section 9 (N-21). Each must also end up on TxDOT's own form.
- **Fail on drafter-fixable quality as well as placeholders:** Sections 1, 3, 4, 5, 6, 8 and 10.
  Section 5 is the main one. Even with every placeholder filled, it would score about 70 because of the
  coverage and evaluator problems below.

## Fatal findings

None. Checked: no price figures anywhere (Section 3 correctly defers to Ali and Kes); dates used (12/18/2026
due date, 12/8/2026 ESBD modification) are sourced to the ESBD posting in P1 S2; the 120-day validity is
in the RFO; no past-performance or customer-reference claims; the demo is consistently described as sample
data. The implementation weeks in SOW 1.2 are a proposal flagged by N-03, not a stated fact.

**Major fact defects (not fatal under the rule, but each must be fixed before submission):**
1. **Citation IDs that do not exist.** "REQ-112" (Section 3) and "REQ-137" (Section 1) are not in
   docs/REQUIREMENTS.md, .colaberry/plan.json, the data model or the RFO. "REQ-008" (Section 4) exists but
   means "cloud-based platform…", not the 25% ownership rule. Internal REQ IDs mean nothing to a TxDOT
   evaluator in any case.
2. **A quotation that cannot be found.** Section 1 quotes the signer as "duly authorized to sign this
   Execution of Response, to submit the Response and to execute a Contract on behalf of Respondent". That
   text is not in the RFO; P1 says form 3-02 has not been read. The nearest RFO text is Solicitation T&Cs
   III.02(c).
3. **Wrong section numbers.** The 120-day irrevocable offer is Solicitation T&Cs **III.01(b)** (line 701),
   not III.02(b). This error comes from P1 Section 1 and should be corrected there too. The duty to tell TxDOT when
   a representation stops being true is **VII.03(a)**, not VII.02.

## Open gaps (each placeholder)

| Need | Where | Type | Owner |
|---|---|---|---|
| N-01 | Section 5 opening, 1.1, 1.6.7 (×3) | decision, **bid-critical** | Ali |
| N-02 | Section 5 SOW 1 | fact | Ali |
| N-03 | Section 5 SOW 1.2 | confirm_rule | Sharath |
| N-04 | Section 5 SOW 1.3; Section 8 | fact | Sharath |
| N-05 | Section 5 SOW 1.4 | file | Sharath |
| N-06 | Section 5 1.5.1, 1.7.4; Section 8 | file | Sharath |
| N-07 | Section 5 1.6.9 | fact | Sharath |
| N-08 | Section 5 2.3; Section 6 A5 | setting | Ali |
| N-09 | Section 5 SOW 3 | file | Sharath |
| N-10 | Section 10 intro, iv, viii, xii | fact | Sharath |
| N-11 | Section 10 vii | confirm_rule | Ali |
| N-12 | Section 6 A6 | approval | Ali |
| N-13 | Section 7 | decision | Ali |
| N-14 | Section 1 (×2) | fact | Ali |
| N-15 | Section 1 | signature | Ali |
| N-16 | Section 1, Section 4 | fact (personal data, on the form only) | Ali |
| N-17 | Section 1 | file | Sharath |
| N-18 | Section 2 | fact | Ali |
| N-19 | Section 3 | approval (pricing) | Ali and Kes |
| N-20 | Section 8 (×2) | file | Sharath |
| N-21 | Section 9 | signature | Ali |
| N-22 | Package (pass/fail 14.1.2) | fact, **pass/fail** | Ali |
| N-23 | Package | decision | Ali |

## Fixable now: findings and revision instructions by document

### Section 1 – Execution of Response (62.8)
1. Line 5–7: remove the quotation, or replace it with RFO text: Solicitation T&Cs III.02(c), "The person
   signing the Execution of Response must have authorization to contractually bind the company." Quote form
   3-02 only after it has been read (N-17).
2. Line 17: change "(VII.02, REQ-137)" to "(Solicitation T&Cs VII.03(a))".
3. Lines 11–15: add the clause letters so an evaluator can check them: VII.02(n) Israel (Gov't Code
   Section 2271.002), (bb) energy companies, (z) firearm entities, (aa) E-Verify (RP-80), (f) child support (Family
   Code Section 231.006).
4. Add III.02(d): the EIN and full firm name and address go on the Execution of Response; and III.02(e):
   a Texas address means the Respondent certifies Texas Bidder status (link to Section 2).
5. Line 24: the 25% ownership SSN row is not sourced in the RFO; mark it "per form 4-05 / 3-02, to be
   confirmed (N-17)" rather than stating it as a requirement of this form.

### Section 2 – Preferences Schedule (59.5)
1. Line 8: the list of preference boxes describes form 2-03, which has not been read. Cite what the RFO
   says instead: Solicitation T&Cs III.04 (Gov't Code Ch. 2155, 34 TAC Section 20.306) and IV.02 (preferences
   decide tie Responses), and III.02(e) (Texas address = Texas Bidder).
2. Otherwise this document fails only on N-18 and on being transferred onto TxDOT's form.

### Section 3 – Price Schedule (53.5)
1. Line 12: "III.02(b)" → "III.01(b)"; say "120 calendar days following the Response Due Date".
2. Line 13: drop "REQ-112"; cite III.03(c), and note it is written for Goods (FOB Destination), so for SaaS
   it means no separate delivery charges.
3. Add the other pricing rules the owners need: III.03(a) firm, all-inclusive fixed prices; III.03(b) the
   unit price governs over the extended price; III.03(d) no tax in prices; SOW 1.5.2 NOTE (offer enhanced
   maintenance options as priced options); SOW 2 (standard training at no additional cost; travel never
   invoiced); SOW 8 (liquidated damages up to 10% of a line item's price when more than 15 days late); SOW
   7 (invoices only after a signed PDRSF).
4. Line 15: name the clause: Contract T&Cs III.11 "Changes to Price".

### Section 4 – Child Support Obligation Schedule (57.3)
1. Line 7: "REQ-008" is the cloud-platform requirement. Replace with Solicitation T&Cs VII.02(f) and Family
   Code Section 231.006, and state that the 25% ownership detail comes from form 4-05 (to be confirmed when read).
2. Otherwise fails only on N-16.

### Section 5 – Approach to Work (62.2): the 80-point section
Coverage (SOW requirements not answered, in SOW order):
1. **Add SOW 4–9.** Section 13 asks for "each requirement set forth in the Statement of Work". Missing: SOW 4
   (acknowledge the definitions, especially ATO 4.1 and CAB 4.2, and say we will support TxDOT ITD's ATO
   before go-live); SOW 5 (compliance with 49 CFR Subtitle A Parts 1–99 and 2 CFR Part 200); SOW 6 (pricing
   per the Price Schedule); SOW 7 (invoice only after a signed PDRSF per deliverable; corrected invoices keep
   their number), which fits the phase-acceptance approach well; SOW 8 (acknowledge liquidated damages and
   say how the plan avoids lateness); SOW 9 (governance: contract manager meetings, Purchase Order Change
   Notice for any change, access coordination).
2. **SOW 1.1**: answer the outcomes the SOW names: accurate debt records, timely payments, streamlined audit
   preparation, transparency across departments. One line each, tied to a feature.
3. **SOW 1.3**: cross-reference Section 8 ("Reference Delivery Methods Schedule").
4. **SOW 1.4**: also cover the "maintenance and support period and service levels including any
   limitations", not only the warranty.
5. **SOW 1.5.2 NOTE**: say whether enhanced maintenance plans are offered, priced in the Price Schedule.
6. **SOW 1.5.3**: the RFO list is "Support Policies, FAQ's, Support SLA's, Online Guides". The draft lists
   user guides, administrator guides, FAQs and release notes. Use the RFO's list.
7. **1.6.3 table row**: replace the elided "Debt-management workflows, debt … deployment" with the full
   scope: compliance reporting, portfolio reporting, payment tracking, disclosure reminders, forecasting tools.
8. **1.6.4**: add configuration documentation and system architecture summaries.
9. **1.6.5**: name the audiences (end users, administrators, support staff) and the materials (training
   materials, reference guides, job aids), not only "See SOW 2.1–2.3".
10. **1.6.9**: add debt-service reporting and how audit-support documentation is produced, not only the
    GASB placeholder.
11. **1.6.10**: answer each named capability: debt-capacity analysis, affordability modeling, issuance
    planning, portfolio optimization, refunding analysis, interest-payment projections, maturity schedules,
    refinancing impact. The draft currently answers only "forecasts are computed from records".
12. **SOW 2**: commit to standard functional and system training "at no additional cost" (the preamble),
    and say what the Price Schedule adds. Under 2.3, add the outcomes of training (what each role can do
    afterwards) and the level of support.
13. **SOW 3 / IRSR**: add the items an evaluator will look for: data stays in the contiguous United States
    (IRSR 3.7); background checks (4.8); certified cybersecurity training (4.4); an Interconnection Security
    Agreement before each connection to a TxDOT system (4.9), since the draft says the system connects to
    TxDOT identity management; business continuity and disaster recovery (3.3); the TxDOT Security
    Questionnaire within five business days (4.3, RFO Section 14.3.3); TxDOT taxonomy (3.1).

Evaluator, proof and clarity:
14. Add a short project-management and staffing block (roles, governance cadence, risk log, status
    reporting). An evaluator scoring "approach" expects it.
15. Lines 56–57: "published as command-center/data-model.json in our repository" points to a file an
    evaluator cannot open. Give the public URL or describe it in one line.
16. Lines 143–144: the demo does not show the notice "raised on the morning it fell due". It shows the
    notice marked overdue after its Dec 8 due date passed, after two reminders. Say exactly that.
17. The proof is a Colaberry demo on sample data, while the platform is still undecided (N-01). Say once,
    plainly, which demo behaviours the chosen platform will provide and how that will be shown at the
    Section 14.4 demonstration; otherwise the proof does not transfer.
18. Strip the internal material before submission: the RFO blockquotes, "DRAFT v1" banner, and the names
    Ali, Kes, Sharath and Basecamp inside placeholders. Keep them in NEEDS.md instead.

### Section 6 – Assumptions Schedule (77.2)
1. Section 13 asks for a "comprehensive list of all Assumptions". Add those Section 5 relies on: TxDOT staff sign
   in through TxDOT identity management (SOW 1.3); TxDOT names a pilot group and makes it available in weeks
   7–10 (SOW 1.2); TxDOT's CAB and ATO timing (SOW 4.1, 4.2); the role set used in training (SOW 2.1).
2. A6 (remote demonstration) conflicts in spirit with RFO Section 14.4, where attendance is mandatory and a site
   visit may be requested. Reword: "Respondent will attend in person or remotely as TxDOT directs", or drop it.
3. A3 (support starts at go-live) could read as changing the Contract Term (RFO Section 5: two years from
   signature). Reword so it clarifies only the start of the support line item, or move it to the Price
   Schedule owners as a question.

### Section 7 – Exceptions Schedule (82.2)
1. Fails only on N-13. One tweak: cite III.06(b) for "shall not be considered", III.06(c) for exceptions
   about software maintenance and usage, and Section 11.2 (ancillary documents count as Exceptions).

### Section 8 – Delivery Method Schedule (55.5)
1. The four rows are a guess at the form's line items and must be replaced by the 8-08 line items (N-20).
   Until then, label the table plainly "draft mapping, not form content".
2. Keep the rows consistent with Section 5 SOW 1.3 and with the Price Schedule's line items.

### Section 9 – Addenda (64.0)
1. Fails only on N-21. Keep the due date as "ESBD shows 12/18/2026, 3:00 p.m." until the addendum text is read.

### Section 10 – AI Explanation (74.9)
1. **vii**: name the IRSR Section 2 categories (Public, Sensitive, Confidential, Regulated) and state the proposed
   category for debt-portfolio data, to be confirmed by TxDOT (N-11).
2. **viii**: say data is stored and processed only in the contiguous United States (IRSR 3.7), and state
   directly whether data leaves TxDOT's environment for a model provider (the question i–xii asks).
3. **x**: give a reliability threshold for go-live (for example, a stated agreement rate, with every
   disagreement reviewed), not only "reported".
4. **iv**: "Optional" is in bold but is not yet confirmed (N-10). Say "Proposed as optional; confirmed
   with the platform".
5. Add the IRSR Section 5 duties, which an evaluator will check: a Contractor AI policy available on request
   (5.2), a NIST AI risk-management framework (5.4), 1 TAC Section 219.11 ethics (5.5), no public-facing AI so 5.6
   does not apply, and help with an AI Risk and Impact Assessment (5.7).
6. The AI described is the demo's risk rating; state whether it is Colaberry's own function or the
   platform's (xii, N-10).

### Package-level
1. Section 5 is 80 of 100 points and is the weakest substantive document. Fix it first (items 1–13).
2. Pass/fail 14.1.2 (N-22, CPA vendor rating) and N-23 are not tracked in any section; keep them on the
   package checklist.
3. Before submission, each schedule (1, 2, 3, 4, 6, 7, 8) must be TxDOT's original form, filled in without
   alteration (RFO Section 3). The markdown files are working notes, not the forms.
4. Run the judge again (run 2) after the revisions.
