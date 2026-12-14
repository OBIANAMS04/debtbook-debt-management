# P1 · Orientation to the pursuit: DebtBook's-Debt Management (TxDOT)

Story: STORY-P1, "Orient to the pursuit" (Release 1, Proposal). Written 2026-12-09.
This is orientation only, so there is no draft here. Every requirement, form and limit below is quoted from
the real solicitation and cited by section and line in our saved copy. Anything the solicitation does not
say is marked **not stated**, never filled in.

**Release 1 is open (2026-12-10).** Release 0 is verified by the portal: all seven stories (STORY-000, 900, 001, 002, 003, 004, 013). This orientation starts from what R0 built:
- Command Center (STORY-000): https://obianams04.github.io/debtbook-debt-management/
- Connected demo (STORY-900): https://obianams04.github.io/debtbook-debt-management/demo/
- R0 workspace, working in the demo on sample data (STORY-001 to 004, 013): https://obianams04.github.io/debtbook-debt-management/app/

## Sources read

| # | Source | What it is | Where |
|---|---|---|---|
| S1 | TxDOT Request for Offer, Solicitation No. 601440000054425 (117 pages: RFO body, Calendar, Solicitation T&Cs, SOW, Information Resources and Security Requirements, Form of Contract, Contract T&Cs) | The solicitation itself | [docs/solicitation/RFO-601440000054425.md](../solicitation/RFO-601440000054425.md) (text copy of the public PDF) |
| S2 | ESBD posting 601440000054425, read live 2026-12-09 | Official due date and addenda status | https://www.txsmartbuy.gov/esbd/601440000054425 |
| S3 | Portal proposal Blueprint (gov project 564c5c05…, generated 2026-12-03) | The platform's parse of the 8 solicitation files | Enterprise portal, gov project record |
| S4 | Ali's kickoff and brief on Basecamp ticket 10572722813 | Instructions, due date, sign-off route | https://app.basecamp.com/3945211/buckets/24865175/todos/10572722813 |

The solicitation package has 8 files (S3 `sourceFiles`): 1-07 Exceptions Schedule.xlsx, 2-03 Preferences
Schedule.pdf, 3-02 Execution of Response.pdf, 4-05 Child Support Obligation Schedule.pdf, 5-04 Price
Schedule.xlsx, 6-06 Assumptions Schedule.xlsx, 7-01 RFO 601440000054425.pdf, 8-08 Delivery Methods
Schedule.xlsx. We have read 7-01 in full. The seven schedules are blank forms we fill in, and their
originals are on TxDOT's Procurement Website.

## 1. Key dates

| Item | Date | Source |
|---|---|---|
| Solicitation posted | 11/18/2026 | S1 Calendar of Events (line 523) |
| Deadline for questions | 12/02/2026 (**closed**) | S1 Calendar; S4 kickoff ("the question window is already closed") |
| TxDOT answers posted | 12/07/2026 | S1 Calendar |
| **Response due (ESBD listing, after Addendum 1 and Addendum 2)** | **22 Dec 2026, 3:00 PM CT**. The RFO Calendar of Events date (S1 line 527) is superseded according to the listing. Addendum 2 was posted 11 Dec 2026. | S2 (updated 13 Dec 2026) |
| Tentative award | 1/8/2027 | S1 Calendar |
| Offer validity | Irrevocable for 120 calendar days following the Response Due Date | S1 Solicitation T&Cs III.01(b) (line 701) |

**Open point, for Ali:** ESBD lists **Addendum 1** and **Addendum 2** and a Response Due Date of **22 Dec 2026,
3:00 PM CT**. The addenda text is on TxDOT's Procurement Website (Euna, formerly Bonfire), which blocks automated
reads, so it is still unread. RFO Section 13, Section 9 says "Respondent must submit a signed copy of each Addendum"
(N-21, open).

**Practice run (Ali, Basecamp, 13 Dec 2026).** This pursuit ends at Ali's final sign-off. Nothing is submitted to
TxDOT and nothing is filed on Bonfire, because SOW 1.6.7 requires a vendor whose "primary commercial offering
[includes] municipal debt administration", and Colaberry is not one.

## 2. Scoring rubric

**Stage 1, Pass/Fail (RFO Section 14.1, lines 374–388).** A Response that fails either criterion is rejected:
- 14.1.1 *Documentation Review*: "pass" only if it includes **all Required Documentation** (the 10
  sections in Section 3 below).
- 14.1.2 *Vendor Performance*: "pass" if the Respondent's CPA Vendor Performance Tracking System rating
  is **A, B, or C**. [PRACTICE PLACEHOLDER: N-22 CPA vendor performance rating]

**Stage 2, weighted best value (RFO Section 14.2, lines 389–414).** "Submissions will be evaluated and scored
on a weighted system to determine the Response offering the best value", using Gov't Code Section 2156.125.

| Criterion (RFO Section 14.2.3, Table 1 – Evaluation Point Values) | Points |
|---|---|
| Respondent's approach to meeting requirements detailed in the SOW | **80** |
| Pricing from Respondent's original submission | **20** |
| **Total** | **100** |

**Stage 3, optional (RFO Section 14.4).** TxDOT may hold presentations, which "may include a site visit or
demonstration", or discussions. Scores move up or down afterwards. **Attendance is mandatory**: an
invited Respondent that does not attend is disqualified. The connected demo (STORY-900) is the asset for
this stage.

What this means for us: 80 of 100 points ride on **Section 5, Approach to Work**. It must address every
SOW requirement **in SOW order** (Section 13 Section 5). Pricing is 20 points and stays with Ali and Kes.

> Correction to the portal Blueprint (S3): it lists one scoring factor, "hundredth of one percent
> (0.01%)", at 1%. That text is the price-adjustment rounding rule in the Contract T&Cs (line 3572), not an
> evaluation factor. The real factors are the 80/20 in Table 1 above.

## 3. Required forms and documents

RFO Section 13 "Organization of Response" (lines 269–347): "Respondent must submit a **separate document for
each section** below. Each document must contain a **header with the section number and title**…
Respondent shall not encrypt or password protect the Response or embed documents within the Response."

| Section | Required document | Form or file | Who fills it | Portal doc (S3) |
|---|---|---|---|---|
| 1 | Execution of Response, **completed and signed** | 3-02 Execution of Response.pdf | Authorized signer (Ali) | `execution_offer` |
| 2 | Preferences Schedule | 2-03 Preferences Schedule.pdf | Us, facts from Ali | (none) |
| 3 | Price Schedule (unit price per line item; becomes a Contract exhibit) | 5-04 Price Schedule.xlsx | **Ali and Kes only** | (none) |
| 4 | Child Support Obligation Schedule | 4-05 Child Support Obligation Schedule.pdf | Ali (needs owner details) | (none) |
| 5 | **Approach to Work**: how we meet each SOW requirement, in SOW order | Our narrative | Us | `technical` |
| 6 | Assumptions Schedule (cite document, section name and number; **no price information**; say "none" if none) | 6-06 Assumptions Schedule.xlsx | Us | (none) |
| 7 | Exceptions Schedule (no blanket exceptions; say "none" if none) | 1-07 Exceptions Schedule.xlsx | Us, approved by Ali | `terms` |
| 8 | Delivery Method Schedule (delivery method for each line item) | 8-08 Delivery Methods Schedule.xlsx | Us | (none) |
| 9 | Signed copy of **each Addendum** (Addendum 1 is posted) | Addendum 1 from the Procurement Website | Ali signs | (none) |
| 10 | **AI Explanation**: all AI used, covering the 12 points i–xii (becomes a Contract exhibit) | Our narrative | Us | (none) |

Representations and certifications: the Israel non-boycott, energy-company non-boycott, firearm-entity
non-discrimination and E-Verify (RP-80) commitments are **representations in the Solicitation T&Cs,
Section VII.02** (lines 975–1160). The Respondent makes them by submitting a Response. The Solicitation
does not list them as separate forms in Section 13. The portal shows them as separate documents (S3
`form_no_boycott_*`). **Decided by Ali, 13 Dec 2026 (N-23):** include every certification the ESBD posting
lists as a stand-alone document.

**Required later, not with the Response:**
- Form 1295 (Certificate of Interested Parties): only "if selected for award… prior to Contract
  execution… if applicable" (line 1104).
- Proof of insurance within 5 Business Days of request (line 1164).
- TxDOT Security Questionnaire within 5 Business Days of request (Section 14.3.3).
- TX-RAMP Level 1 and 2 compliance, only "if TxDOT determines and informs Contractor" (IRSR, line 1995).
- SOC 1 Type 2 and SOC 2 Type 2 reports (IRSR Section 4.10).

**Not required by this solicitation:**
- The portal flags a HUB Subcontracting Plan as "needs input". The RFO text does not mention a HUB
  Subcontracting Plan. **Decided by Ali, 13 Dec 2026 (N-23):** none is added; the question is put to TxDOT in
  the Purchasing Contact email (P2). That email is not sent in this practice run (N-24), so no plan is included.
- The Conflict of Interest Questionnaire (CIQ) applies to local government only (S3).

## 4. Page limits

**Not stated.** The RFO sets **no page limit, font or spacing rule** for any section; we searched the
whole text for page, font and spacing limits. The portal Blueprint agrees: `pageLimit: null` on all 13
proposal documents. The format rules that **are** stated:
- One separate document per Section 13 section.
- A header in each document with the section number and title.
- No encryption, no password protection, no embedded documents.
- Schedules "fully completed… without alteration" (Section 3).
- Section 5 in SOW order.

## 5. How to submit, and what disqualifies

- **Submit** one signed and dated Response **through the Procurement Website** (TxDOT's Euna portal,
  formerly Bonfire) by the deadline (Section 12.1). A Response **sent by email to TxDOT staff is invalid**
  (Section 12.2). Physical delivery needs a Purchasing Contact at least 3 Business Days ahead (Section 12.3).
  - Note: the portal Blueprint says the submission method is "ESBD". ESBD is only where the notice is
    posted (Section 6). Submission goes through the Procurement Website.
- **Contact rule.** Only the Purchasing Contacts may be contacted:
  - Primary: Vanessa Spurlock, CTCD, CTCM.
  - Secondary: Sara Marquez, CTCD, CTCM.
  - Contacting any other TxDOT employee can disqualify us (Section 8.1). Members of the evaluation team must
    not be contacted (Section 14.2.1).
  - P2 must keep to this rule. Questions closed on 12/02, so any client contact now is for logistics only
    and goes through Ali.
- **Elimination risks** (S1 and S3):
  - Missing any Required Documentation.
  - A Vendor Performance rating below C.
  - Unidentified terms or ancillary documents (Section 11, III.06).
  - Trying to make TxDOT sign another agreement, such as a licence or order form (III.06(d)).
  - Skipping an invited presentation.
  - Assumptions or Exceptions that materially change the Solicitation (Section 10.3, Section 11.1).

## 6. What the SOW asks for (the outline Section 5 must follow)

The SOW (S1 lines 1417–1822) asks for a **purpose-built** debt-management SaaS. "ERP, budgeting, capital
planning, infrastructure, procurement and general financial systems" are excluded as substitutes (1.1).

| SOW section | Requirement |
|---|---|
| 1.1 | Functional specifications |
| 1.2 | Installation and configuration (piloted, tested, fully functional) |
| 1.3 | System requirements |
| 1.4 | Warranty (the publisher's standard) |
| 1.5 | Maintenance and support |
| 1.6.1–1.6.10 | Deliverables:<br>• platform<br>• data import and validation<br>• workflows<br>• documentation<br>• training<br>• support<br>• portfolio management<br>• continuing-disclosure compliance<br>• debt accounting and reporting<br>• forecasting and refunding analysis |
| 1.7.1–1.7.10 | Acceptance criteria:<br>• functional<br>• data accuracy<br>• configuration<br>• performance<br>• security<br>• go-live<br>• portfolio<br>• disclosure<br>• accounting<br>• forecasting validation |
| 2.1–2.3 | Training plan, curriculum, and train-the-trainer sessions |
| 3, 3.1 | Additional IT requirements, including Artificial Intelligence |
| Exhibit | Information Resources and Security Requirements:<br>• data<br>• encryption<br>• accessibility<br>• data location<br>• SOC reports<br>• AI (Section 5) |

The solicitation's title names "DebtBook", but the SOW body describes a generic purpose-built platform.
The Solicitation T&Cs (II.02, line 653) treat brand names as descriptive unless the Solicitation says
otherwise (Gov't Code Section 2155.067). The bid strategy (our own platform, or reselling or partnering) is a
decision for Ali, and P3 will raise it as a need.

## 7. What R0 already gives the proposal

- **Command Center** (STORY-000, verified, 38 points): https://obianams04.github.io/debtbook-debt-management/
  It shows the requirements, traceability matrix, data model and release plan, and it maps the SOW rows to
  stories for Section 5.
- **Connected demo** (STORY-900, verified, 38 points): https://obianams04.github.io/debtbook-debt-management/demo/
  It shows one sample day in the debt book: the Series 2020B case file, an overdue continuing-disclosure
  notice, and an AI forecast held for human review. It is the evidence for SOW 1.6.7–1.6.10 and 1.7.7–1.7.10,
  for the Section 14.4 demonstration, and for the human-in-the-loop answers in Section 10 (AI Explanation).
  It works in the demo on sample data and is not connected to any TxDOT system.

## 8. Needs this orientation raises (go to P4, routed to Ali or Sharath)

0. **Bid-critical, SOW 1.6.7 (line 1534):** the solution must be "a purpose-built debt management platform" and
   TxDOT "require[s] vendors primary commercial offering to include municipal debt administration as a core
   function". Colaberry's eligibility depends on Ali's bid strategy (prime with our own platform, or partner
   or resell a vendor whose core offering is debt administration). Decide this first, because it shapes
   Section 5.
1. Addenda 1 and 2: read and sign them on the Procurement Website (Ali; only a registered vendor can open
   them). The ESBD listing shows the Response Due Date as 22 Dec 2026, 3:00 PM CT.
2. Bid strategy against a solicitation titled "DebtBook": our own platform, or reseller or partner (Ali).
3. Section 3 Price Schedule, Section 1 signature, Section 4 child-support details, and the Section 2
   preferences facts (Ali and Kes; never posted on Basecamp).
4. CPA Vendor Performance rating (pass/fail 14.1.2) and CMBL registration (Ali).
5. Whether to include stand-alone certification documents, as the portal shows, and whether a HUB
   Subcontracting Plan is wanted even though the RFO does not mention one (Ali). Answered 13 Dec 2026 (N-23):
   include the listed certifications; ask TxDOT about the HUB plan.

## P1 acceptance, checked

- [x] **R1 open; P1 points to the Command Center and the connected demo built in R0**: Section 7. Both are
  verified on the portal (2 of 21 stories, 76 points).
- [x] **Rubric, forms and page limits named before any drafting**: Section 2 (Pass/Fail, then 80/20 best value),
  Section 3 (10 required documents plus the later forms), Section 4 (no page limits stated; format rules listed).
- [x] **Cites the real solicitation and invents nothing**: every item cites S1 to S4 by section or line.
  Gaps are marked "not stated" or "open point". Three places where the portal Blueprint differs from the
  RFO are flagged, not copied: the scoring factor, the submission method and the HSP.
