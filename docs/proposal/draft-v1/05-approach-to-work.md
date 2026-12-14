# Section 5 – Approach to Work

Response to TxDOT Solicitation No. 601440000054425, DebtBook's-Debt Management · Respondent: Colaberry ·
DRAFT v1 / NOT FOR SUBMISSION

> RFO Section 13, Section 5: "The description must clearly demonstrate how Respondent will meet each requirement
> set forth in the Statement of Work, addressing the requirements in the order in which they appear in the
> Statement of Work." This section is scored at 80 of 100 points (RFO Section 14.2.3, Table 1).

## Our approach in one paragraph

Colaberry delivers the work with **a qualifying debt-administration SaaS partner (placeholder)**: a partner whose
primary commercial offering is municipal debt administration (SOW 1.6.7) and whose platform is the system of
record. [PLACEHOLDER: N-01 a qualifying debt-administration SaaS partner (placeholder). No partner is named in
this practice run. A real Response must name the platform: Solicitation T&Cs II.02, "Respondent must include
the manufacturer, brand or trade name, product number, and other identifying information for any product
offered in the Response."]

[PLACEHOLDER: N-29 experience and references. Where Colaberry and the platform publisher have delivered
debt-management software to public-sector issuers, and references TxDOT may check (RFO Section 14.3.2).
Only real engagements, named with the client's consent.]

Whichever platform is chosen, our delivery approach is the same:
- **One system of record for every TxDOT debt obligation.** Each bond, note and loan is one record with its
  schedules, documents and history attached, loaded from TxDOT's data and reconciled to source before
  go-live (SOW 1.1, 1.6.2, 1.6.7).
- **Continuing-disclosure filings that cannot be missed silently.** Each filing has an owner and reminders,
  and a missed date turns it overdue and raises it to the manager (SOW 1.6.8, 1.7.8).
- **Accounting schedules generated, not retyped.** Entries come from the payment schedules and trace back to
  them, so audit support is produced, not assembled (SOW 1.6.9, 1.7.9).
- **Forecasts that a person reviews before anyone relies on them.** If the chosen platform has an AI risk
  rating (N-10, N-32), it is only a proposal that a TxDOT debt manager accepts or overrides (SOW 1.6.10;
  Section 10).

**What our demo and prototype show, and what they do not.** We built two things to test this approach
before bidding. Both run on sample data only: every person and figure in them is invented, and neither is
connected to any TxDOT system. Neither is a deployed product, and neither is the proposed platform
(see N-01 above).
- **The connected demo** (STORY-900), https://obianams04.github.io/debtbook-debt-management/demo/ , is a
  clickable walkthrough of one sample day in a debt book: the Series 2020B case file, an overdue disclosure
  notice, and an AI risk rating held until the debt manager accepts or overrides it.
- **The working prototype**, https://obianams04.github.io/debtbook-debt-management/app/ , is a workspace
  built story by story, each story with acceptance tests. It shows how we mean to configure, test and run
  each part of the work. The table maps each SOW item to the story that shows it; SOW 1.6.7 to 1.6.10
  below describe that evidence in more detail.

| SOW | What the working prototype shows on sample data | Story |
|---|---|---|
| 1.1, 1.6.7 | Each debt obligation is one record of its type, created and changed only through validated edits; each change is kept with who, when, before and after | STORY-001, STORY-019 |
| 1.6.2, 1.7.2 | A stale edit is refused, each saved record is read back and compared, and an audit pack reconciles payments to schedule lines and names any change with no audit entry | STORY-014 |
| 1.6.3, 1.7.7 | An issuance generates its repayment schedule; the schedule can never promise more principal than is owed; each debt moves draft → active → paid off → closed only when the record supports it | STORY-010, STORY-013 |
| 1.6.4 | Documentation under version control: a reader can report a section as outdated, the owner saves a new version, and a change made outside version control is detected | STORY-017 |
| 1.6.5, 2.2, 2.3 | Training per role, with a guide built from the permissions each role really has and a knowledge check that records who passed | STORY-012 |
| 1.6.6, 1.5.2 | An update is applied only with a change-approval reference, in one all-or-nothing write, and is rolled back if its check fails; a support request past its target time is escalated | STORY-016 |
| 1.6.8, 1.7.8 | Reminders ahead of each filing's due date, the filing turned overdue when the date passes, retries when a reminder cannot be delivered, and a filing history that names any gap | STORY-018 |
| 1.6.9, 1.7.9 | Amortization schedules by TxDOT fiscal year, and a GASB reporting-support schedule built from them; each element is checked, and a failed check says why | STORY-015 |
| 1.6.10, 1.7.10 | Debt-service projections that reconcile to the outstanding balance to the cent, portfolio analyses, and an alert naming the missing data instead of a number; every result waits for a person | STORY-009, STORY-011 |
| 1.7.5 | Role-based access with field masking, refused requests logged as security events, encrypted transmission with no plain-text fallback, and a compliance report over the audit trail | STORY-006, STORY-007 |
| IRSR 4.9 | An interconnection tried only against a **simulated** TxDOT ledger in our own repository: every call has a timeout and capped retries, and every attempt is logged | STORY-004 |

The prototype shows our method. It does not show that the proposed platform has these functions
(N-01, N-07), and it is not experience with a public issuer (N-29).

If TxDOT invites us to a presentation under RFO Section 14.4, we will show the same four behaviours in the
proposed platform, on sample or TxDOT-provided data: (1) one obligation's case file, (2) a disclosure that
turns overdue with its history, (3) an accounting entry traced to its payment schedule, (4) a forecast held
until a person reviews it, including the AI rating behind it if the platform has one (N-10, N-32). [PLACEHOLDER: N-01 a qualifying debt-administration SaaS
partner (placeholder) provides these behaviours.]

## Project management and staffing

| Role | What the role does | Name |
|---|---|---|
| Engagement lead (TxDOT's single point of contact, SOW 4.6 "POC") | Accountable for every deliverable; meets the TxDOT contract manager (SOW 9.2.3) | [PLACEHOLDER: N-02] |
| Project manager (SOW 4.5 "PM") | Plan, schedule, risk log, weekly status report | [PLACEHOLDER: N-02] |
| Configuration and data lead | Configuration record, data mapping, reconciliation report | [PLACEHOLDER: N-02] |
| Training lead | Training plan, curriculum, sessions (SOW 2) | [PLACEHOLDER: N-02] |
| Support lead | Maintenance and support after go-live (SOW 1.5) | [PLACEHOLDER: N-02] |

How the work is governed:
- **A dated plan.** At kickoff we give TxDOT a plan listing every deliverable, its due date, the TxDOT
  input it depends on, and the PDRSF that closes it (SOW 7).
- **Status.** We propose a written status report each week during implementation and each month during
  support. It shows progress against the plan, open risks and issues, and decisions needed from TxDOT.
- **Risk log.** Every risk and dependency has an owner and a date. A risk to a due date is raised in the
  next status report, not at the due date.
- **Changes.** No change to the work proceeds without a Purchase Order Change Notice (SOW 9.1).
- **People.** Everyone who needs access to TxDOT data or systems completes the background check required by
  the Information Resources and Security Requirements (IRSR 4.8)
  and certified cybersecurity training (IRSR 4.4) first. Personnel meet Solicitation T&Cs II.05.

---

## SOW 1 – Requirements (scope)

SOW 1 asks for a fully functional debt-management SaaS "and all associated services": implementation,
configuration, licences, user training, maintenance and support, kept "operational, secure, and updated in
accordance with industry best practices and all applicable standards throughout the period of performance".

**Our response.** We provide all of these as one engagement under one accountable engagement lead (above).
- The phases are: Confirm → Configure → Migrate and validate → Pilot → Go-live → Support.
- Each phase ends at the acceptance checks in SOW 1.7, so TxDOT accepts against its own criteria, not ours.
- The platform is kept operational, patched and updated for the full Contract Term (SOW 1.5).
- SOW 1 also requires that "All services must be executed in alignment with the technical, security, and
  performance requirements outlined in this Statement of Work". Each of those requirements is answered
  below in SOW order, and each is tested before go-live through the acceptance checks in SOW 1.7.

## SOW 1.1 – Functional specifications

TxDOT requires a **purpose-built debt management platform**, cloud-based. "ERP, budgeting, capital
planning, infrastructure, procurement and general financial systems" are excluded as substitutes. It must
centralize all outstanding debt obligations, manage municipal bond issuances, track payment schedules,
automate financial reporting and support required disclosures.

**Our response.**
- **Purpose-built and cloud-based.** The platform is that of a qualifying debt-administration SaaS partner
  (placeholder). [PLACEHOLDER: N-01 a qualifying debt-administration SaaS partner (placeholder), with a
  statement from its publisher that it is purpose-built for municipal debt administration and delivered as
  SaaS.] It is not an ERP or a
  general financial system.
- **The obligation is the centre of the data model.** Each debt obligation links its bond issue, payment
  schedule, disclosure agreements, accounting entries and forecasts. We have modelled this as 16 linked
  record types; the model is public at
  https://obianams04.github.io/debtbook-debt-management/command-center/data-model.json .

The SOW names four outcomes. This is how each is met:

| Outcome (SOW 1.1) | How it is met | Where it is checked |
|---|---|---|
| Accurate debt records | One record per obligation; existing data is imported and reconciled to TxDOT's source documents before go-live | 1.6.2, 1.7.2 |
| Timely payments | Every payment date sits on the obligation's payment schedule, and the people responsible see what is due ahead of each date | 1.6.3, 1.7.1 |
| Streamlined audit preparation | Accounting schedules are generated from the payment schedules, each entry traces to its source record, and every change is kept in an audit history | 1.6.9, 1.7.9 |
| Financial transparency across departments | Role-based access lets other TxDOT departments and auditors see the same records read-only, without copies | 1.6.1, 1.7.3, 1.7.5 |

Bond issuances, payment schedules, reporting and disclosures are handled in SOW 1.6.7–1.6.10 below, each with
the acceptance check that proves it (SOW 1.7.7–1.7.10).

## SOW 1.2 – Installation and configuration

The vendor performs "all installation, initial setup, and configuration tasks required to deliver a final
product that has been piloted, tested and is fully functional for TxDOT users", including reports and
debt-management workflows for TxDOT's business needs and rules.

**Our response.**
1. **Confirm (weeks 1–2).**
   - Workshops with TxDOT's debt team turn TxDOT's business rules into a written configuration record:
     roles, approval steps, report formats and reminder rules.
   - TxDOT signs off that record before anything is configured.
2. **Configure (weeks 3–6).** We set up roles and permissions, workflows, report templates and disclosure
   reminders from that record. Every setting can be traced back to a line in it.
3. **Migrate and validate (alongside Configure).** TxDOT's existing debt data is mapped, test-loaded and
   reconciled to TxDOT's source documents (SOW 1.6.2, 1.7.2). The reconciliation report is accepted before
   the pilot starts, so the pilot runs on validated data.
4. **Pilot (weeks 7–10).**
   - A TxDOT pilot group runs real tasks on migrated data: record a payment, file a disclosure, produce the
     period's accounting schedule, run a forecast.
   - Defects are logged, fixed and re-tested.
   - [PLACEHOLDER: N-03 week numbers to be confirmed against the platform's standard implementation plan.]

5. **Go-live.** Go-live follows TxDOT ITD InfoSec's Authorization to Operate (SOW 4.1), CAB review where it
   applies (SOW 4.2), and TxDOT's written confirmation that every deliverable is complete and every
   acceptance criterion is met (SOW 1.7.6). The cut-over loads the final reconciled data, and the pilot
   group's open defects are closed or accepted in writing by TxDOT first.
6. **Support.** On go-live the engagement moves to maintenance and support under SOW 1.5 and 1.6.6 for the
   rest of the Contract Term. The support lead handles support requests; the engagement lead stays TxDOT's
   single point of contact.

All installation and setup is done by us; TxDOT's part is the business rules, the pilot group and the
approvals (Assumptions A2, A6 and A8).

## SOW 1.3 – System requirements

The vendor must specify "the method that will be used to deliver the software, login requirements, special
system requirements or other requirements to ensure software is fully functional within the TxDOT
environment. Reference Delivery Methods Schedule."

**Our response.**
- [PLACEHOLDER: N-04 delivery method, supported browsers, login method and hosting location, from the
  platform publisher.]
- The delivery method for each line item is given in Section 8, Delivery Method Schedule.
- We propose that TxDOT staff sign in through TxDOT identity management (Assumption A7). Every connection
  between the platform and a TxDOT system uses a secure channel and has an executed Interconnection Security
  Agreement before it is connected (IRSR 4.9; see SOW 3).

## SOW 1.4 – Warranty

The vendor must specify "the Publisher's standard warranty, maintenance and support period and service
levels including any limitations".

**Our response.**
- **Warranty:** [PLACEHOLDER: N-05 the publisher's standard warranty, quoted from its terms, with any
  limitations.] It extends to TxDOT (Solicitation T&Cs II.04) and is not offered as a separate agreement
  for TxDOT to sign (Solicitation T&Cs III.06(d)).
- **Maintenance and support period:** the full Contract Term, including any renewal or extension TxDOT
  exercises (RFO Section 5).
- **Service levels and limitations:** [PLACEHOLDER: N-06 support hours, channels, response and resolution
  times, availability target, and any stated limitations, from the publisher's SLA.]

## SOW 1.5 – Maintenance and support (1.5.1–1.5.3)

**Our response.**
- **1.5.1 Standard maintenance and support** included with the standard licence: "annual updates, patches
  and fixes needed to improve functionality and keep the software in working order", for the full Contract
  Term. [PLACEHOLDER: N-06 the SLA figures.]
- **1.5.2 Patching and upgrades** follow a patching and upgrade process agreed with TxDOT and TxDOT CAB
  procedures (SOW 4.2). Releases are announced in advance, and no change reaches TxDOT users untested.
- **1.5.2 NOTE, enhanced plans.** Any additional or enhanced maintenance and support plans are offered as
  separate options in the Price Schedule (Section 3), so that TxDOT can select the level it needs.
  [PLACEHOLDER: N-26 whether the publisher offers enhanced plans, and what each includes.]
- **1.5.3 Support documentation.** We provide, kept current with each release: **Support Policies, FAQ's,
  Support SLA's, Online Guides** (the RFO's list), plus the TxDOT-specific documentation in 1.6.4.

## SOW 1.6 – Deliverables

| SOW | Deliverable (SOW wording, shortened) | How we deliver it | How TxDOT checks it |
|---|---|---|---|
| 1.6.1 | A fully configured, production-ready SaaS platform tailored to TxDOT's debt-management business rules, debt compliance and portfolio reporting needs, user roles and data requirements | Configure phase, from the signed configuration record | 1.7.3, 1.7.6 |
| 1.6.2 | Import and validation of existing debt records, payment schedules, amortization structures, disclosure requirements and historical data | Field-by-field mapping, test loads, then a reconciliation report: every obligation, principal and payment total matched against TxDOT's source before go-live | 1.7.2 |
| 1.6.3 | Deployment of debt-management workflows, debt compliance reporting and portfolio reporting structures, including payment tracking, disclosure reminders and forecasting tools | Workflows for recording, approving, filing and reporting, each assigned to a named TxDOT role; compliance and portfolio reports built to TxDOT's formats; payment tracking on each schedule; disclosure reminders from each agreement; forecasting set up on migrated data | 1.7.1, 1.7.3, 1.7.8, 1.7.10 |
| 1.6.4 | Complete, up-to-date documentation: user guides, administrator guides, configuration documentation and system architecture summaries | TxDOT-specific user and administrator guides; the signed configuration record as the configuration documentation; a system architecture summary with the data flow diagrams required by IRSR 3.1. All kept current with each release. | 1.7.6 |
| 1.6.5 | Initial training for TxDOT end users, administrators and support staff, with training materials, reference guides and job aids | Sessions for each of the three audiences, with materials, a reference guide per role and one-page job aids for common tasks (see SOW 2) | 2.1–2.3 |
| 1.6.6 | Ongoing maintenance and support: updates, patches, issue resolution and monitoring | Updates and patches as in SOW 1.5. **Issue resolution:** every issue is logged with a reference, a priority set with TxDOT, an owner and a target time from the SLA (SOW 1.4), and is closed only when TxDOT confirms it is fixed. **Monitoring:** platform availability and support performance are reported against the SLA in the monthly status report. **TxDOT's operational needs:** debt-service payment dates and disclosure due dates are known from the system, so releases are not scheduled close to them and issues that put one at risk are raised to the top priority. | 1.7.4 |

### 1.6.7 – Specialized debt portfolio management

The platform must be "the system of record for all debt obligations, including bonds, notes, loans, debt
service schedules, amortization schedules, refunding transactions, and associated documentation". The
vendor's "primary commercial offering [must] include municipal debt administration as a core function".

**Our response.**
- Every obligation type in that list is a record type, with its schedules and documents attached.
- Refunding transactions link the old series to the new one, so history is never overwritten.
- **Demonstrated on sample data:** the connected demo's Series 2020B case file (STORY-900) shows the
  obligation, its payment schedule, its disclosure filings, accounting entries and forecast together. Each
  row opens one level down. The working prototype keeps each obligation as the record of its type, with
  every change audited, and tracks its lifecycle from issuance to close (STORY-019, STORY-010).
- The vendor qualification rests on a qualifying debt-administration SaaS partner (placeholder).
  [PLACEHOLDER: N-01 a qualifying debt-administration SaaS partner (placeholder), and its statement that its
  "primary commercial offering" includes municipal debt administration as a core function.]

### 1.6.8 – Continuing disclosure compliance management

Native tracking of "disclosure agreements, filing schedules, automated reminders, workflow assignments,
filing status monitoring, and audit history".

**Our response.**
- Each disclosure agreement creates its filing schedule.
- Each filing is assigned to a named person, and reminders go to that person ahead of the due date.
- A missed date turns the filing **overdue** and raises it to the responsible manager, rather than going
  quiet.
- Every status change is kept in the audit history.
- **Demonstrated on sample data:** in the connected demo (STORY-900) the reminder job sent a second
  reminder for the Series 2020B event notice the day before it was due, and marked the notice overdue after
  its Dec 8 due date passed with nothing filed. The notice shows its owner and its history.
- **Demonstrated in a working prototype on sample data (STORY-018):** reminders go out 30 days, 7 days and
  1 day before the due date and again when it is overdue, each stage once. A reminder that cannot be
  delivered is recorded as not sent, with the reason, and retried; after three failed attempts
  administrators are alerted. The filing's history lists events, reminders and changes in time order and
  names any gap, such as a filing marked filed with no record of the filing.

### 1.6.9 – Debt accounting and debt reporting

The platform "must provide automated debt accounting schedules, GASB-compliant reporting support, debt-service reporting, and
audit-support documentation required for annual financial reporting."

**Our response.**
- **Accounting schedules:** entries are generated from the payment schedules, not retyped. Each entry carries
  the obligation and period it came from.
- **GASB reporting support:** [PLACEHOLDER: N-07 the platform's GASB reporting outputs, named from the
  publisher's documentation.]
- **Debt-service reporting:** debt service due and paid, by period, by obligation and for the whole
  portfolio, produced from the same payment schedules.
- **Audit-support documentation:** for each reporting period, the accounting schedule with each figure
  traced to its source record, the reconciliation to imported records (SOW 1.7.9), and the audit history of
  changes in the period, exportable for TxDOT's auditors.
- **Demonstrated in a working prototype on sample data (STORY-015, STORY-014):** amortization schedules by
  TxDOT fiscal year (September 1 to August 31) are generated from the payment schedules, and a GASB
  reporting-support schedule is built from them: changes in long-term debt, debt service to maturity, and
  direct borrowings shown apart from other debt. Each element is checked, and a debt with missing or
  inconsistent data gets no schedule and is listed with the reason. An audit pack gives the change register
  for the period and a digest that shows any later change to it. This is support for the preparer, not an
  auditor's opinion; how each debt is classified is for TxDOT to confirm.

### 1.6.10 – Debt forecasting, refunding analysis, affordability, issuance planning, portfolio optimization

The SOW asks for "long-range debt service forecasting, debt-capacity analysis, interest payment projections,
maturity schedules, and refinancing impact analysis", within debt forecasting, refunding analysis, debt
affordability modeling, debt issuance planning and portfolio optimization.

**Our response.** All of these run on current and historical records in the system of record, so a forecast
starts from the same figures as the accounting schedules.

| Capability (SOW 1.6.10) | What TxDOT gets |
|---|---|
| Long-range debt-service forecasting | Debt service projected by year across the life of every outstanding obligation |
| Interest payment projections | Interest by period from each obligation's rate and schedule |
| Maturity schedules | Principal maturing by year, per obligation and for the portfolio |
| Debt-capacity analysis and affordability modeling | Projected debt service compared with limits and revenue assumptions that TxDOT enters |
| Debt issuance planning | A planned issue added as a scenario, showing its effect on future debt service before it is issued |
| Refunding analysis and refinancing impact | An outstanding series compared with a refunding scenario: debt service before and after |
| Portfolio optimization | Scenarios compared side by side across the portfolio |

- [PLACEHOLDER: N-07 the platform's name for each of these functions, from the publisher's documentation.]
- If the chosen platform has an AI risk rating that feeds a forecast (N-10, N-32; Section 10), its output is a **proposal**. It is
  released only after a TxDOT debt manager accepts or overrides it, and the override is recorded. See
  Section 10, AI Explanation.
- **Demonstrated on sample data:** in the connected demo (STORY-900) the 2027 forecast for Series 2020B is
  held for review until the debt manager accepts or overrides the AI risk rating.
- **Demonstrated in a working prototype on sample data (STORY-009, STORY-011):** each projection keeps
  every unpaid scheduled payment as scheduled and must reconcile to the outstanding balance to the cent, or
  it is not issued. Portfolio analyses give debt service by fiscal year, the peak year, principal retired
  within five years and the interest effect if variable rates rise. Missing inputs give an alert naming
  them, never an invented number. The arithmetic is deterministic and calls no AI service.

## SOW 1.7 – Acceptance criteria

We propose to meet each acceptance check with a written test, signed off by TxDOT. Checks 1.7.1–1.7.5 and
1.7.7–1.7.10 are run with TxDOT in the pilot; 1.7.6 is TxDOT's final approval at go-live. The RFO states
each check as a sub-clause (1.7.1.1 to 1.7.10.1); the table uses the heading numbers.

| SOW | Check | Our evidence |
|---|---|---|
| 1.7.1 | Functional validation: debt tracking, payment scheduling, reporting, forecasting, disclosure tracking and workflow execution per TxDOT business rules | Test script per configuration-record rule; pass or fail recorded |
| 1.7.2 | Data accuracy and integrity: payment schedules, maturity tables, interest calculations and disclosure requirements reconciled to TxDOT source documents | Reconciliation report: counts and totals match TxDOT's source, exceptions resolved |
| 1.7.3 | Configuration completion: workflows, permissions, roles, reports, dashboards, alerts, business rules | Checklist generated from the configuration record, each item demonstrated |
| 1.7.4 | Performance and availability: login, data access, report execution, workflow responsiveness | [PLACEHOLDER: N-06 the publisher's SLA figures] measured over the pilot |
| 1.7.5 | Security and compliance verification: authentication, secure transmission, role-based access, audit logging | Evidence pack against the IRSR (see SOW 3), also used for TxDOT's ATO (SOW 4.1) |
| 1.7.6 | Final go-live approval | TxDOT's written confirmation; nothing goes live before it |
| 1.7.7 | Debt portfolio administration: issuance, repayment schedules, refunding relationships, maturity tracking, history | Lifecycle walk-through on migrated obligations |
| 1.7.8 | Continuing disclosure: track requirements, generate filing schedules, automated notifications, audit-ready history | Filing schedule, reminder, overdue status and audit trail shown on real agreements |
| 1.7.9 | Debt accounting: schedules and reports reconcile to imported records and support annual financial statements | Period schedule generated and traced to source records |
| 1.7.10 | Forecasting: debt-service forecasts, maturity projections, portfolio analyses from current and historical data | Forecast and refunding scenario run on migrated data, reviewed by a TxDOT debt manager |

## SOW 2 – Training (2.1–2.3)

SOW 2: "Vendor must provide standard functional and system user training along with comprehensive
documentation, including methods of delivery, at no additional cost."

**Our response.** Standard functional and system user training and the documentation in SOW 1.5.3 and 1.6.4
are provided **at no additional cost**. Where the Price Schedule specifies them, we also provide:
- **2.1 Training plan.** Presented to the designated TxDOT representative for approval. It sets out the
  content, each user group (end users such as debt managers and approvers; administrators; support staff;
  auditors with read-only access; Assumption A9) and a schedule tied to the pilot and go-live dates.
- **2.2 Curriculum.** Built on TxDOT's own configuration and examples. No generic curriculum is used unless
  the designated TxDOT representative approves it.
- **2.3 Sessions.** Train-the-trainer sessions so TxDOT keeps the skill in-house, plus end-user sessions.
  Methods of delivery: live remote sessions, on-site sessions when TxDOT asks (Assumption A5), recordings,
  reference guides and job aids. [PLACEHOLDER: N-08 number of sessions and attendees, which depends on the
  line items in the Price Schedule.]

Outcomes of training, checked at the end of each session:

| Audience | Can do afterwards, unaided |
|---|---|
| End users (debt managers, approvers) | Record a payment, file and close a disclosure, produce a period's accounting schedule, run and review a forecast, accept or override an AI rating if the platform has one (N-10, N-32) |
| Administrators | Manage users and roles, change a reminder rule or report template, read the audit history |
| Support staff and TxDOT trainers | Answer first-line questions from the guides and job aids, log a support case, and run the end-user course |

Level of support during training: a trainer is present for every live session, and questions raised in
training are answered in writing and added to the FAQ.

SOW 2, NOTE: we will not invoice travel costs, per diem or other out-of-pocket expenses for training.

## SOW 3 – Additional IT requirements, including 3.1 Artificial Intelligence

SOW 3: "Must comply with the requirements in the following attachments: 3.1. Artificial Intelligence". We
comply with the Artificial Intelligence attachment and with the Information Resources and Security
Requirements (IRSR) exhibit to the SOW.

**Our response.**

| IRSR | What we do |
|---|---|
| 2 Types of data | TxDOT data is handled under its category (Public, Sensitive, Confidential or Regulated) and the matching standard in 4.5. See Section 10, point vii. |
| 3.1 Data dictionaries and flow diagrams | TxDOT data uses the TxDOT taxonomy, with documented data dictionaries and data flow diagrams, including security protocols |
| 3.2 Data transfer | At the completion of each deliverable, TxDOT data is transferred to TxDOT in a format approved by ITD, with its metadata attached |
| 3.3 Backup and disaster recovery | Business continuity procedures and a disaster recovery plan are maintained for the platform and our services |
| 3.4 Open records | No information is released in response to an open records request without TxDOT's written approval |
| 3.5 Encryption | Sensitive, Confidential and Regulated data are encrypted in transit and at rest (SC-08, SC-13, SC-28) |
| 3.6 Accessibility | Products meet 1 TAC Chapters 206 and 213 |
| 3.7 Data location | All TxDOT data is stored, processed, accessed, viewed, transmitted and received only within the contiguous United States. [PLACEHOLDER: N-04 the publisher confirms its hosting location meets this.] |
| 3.8 Data destruction | At contract end, after TxDOT confirms receipt of its data, all TxDOT data in our environments is removed and sanitized |
| 4.1 Safeguards | Administrative, physical and technical safeguards per TxDOT and DIR Security Controls Catalog Standards |
| 4.2 Incidents | Any potential cybersecurity incident or breach involving TxDOT data is reported immediately through the Report Cybersecurity Incident page on TxDOT.gov |
| 4.3 Security Questionnaire | A current TxDOT Security Questionnaire within five business days of request (also RFO Section 14.3.3). Where the platform is a third party's, we obtain its answers (IRSR 4.9(c)). |
| 4.4 Security training | Everyone who will access a TxDOT computer system or database completes a TxDOT-approved cybersecurity training program certified under Government Code Section 2063.104, with verification as TxDOT designates |
| 4.5 Standards | Controls baseline per data category; TX-RAMP Level 1 and Level 2 if TxDOT determines it applies. [PLACEHOLDER: N-09 TX-RAMP status of the platform.] |
| 4.6 Laws and regulations | We comply with the laws IRSR 4.6 lists as they apply, including 1 TAC Chapters 206, 213, 219 and 477, Government Code Chapters 552, 2054 and 2063, Penal Code Chapter 33, and Business and Commerce Code Chapter 552 on Artificial Intelligence (see SOW 5 and Section 10) |
| 4.7 Prohibited technologies | No Prohibited Technology is provided |
| 4.8 Background checks | A background check covering every item in 4.8(c) before anyone receives access to a TxDOT system or to TxDOT data at a Moderate or High baseline; no one with an unfavorable result is given access; documentation on request; any change in status reported immediately |
| 4.9 Interconnection Security Agreement | An executed ISA for each interconnection between the platform and a TxDOT system (for example, identity management), provided to TxDOT before connection |
| 4.10 SOC reports | SOC 1 Type 2 and SOC 2 Type 2 reports where 4.10 applies, provided within 15 days of receipt, and the people who can discuss them made available to TxDOT on written request. Any SOC report details the publisher supplies are marked confidential or proprietary in the Response (Solicitation T&Cs III.05); nothing else is marked. [PLACEHOLDER: N-09 report availability from the publisher.] |
| 4.11 VDI | If any of our staff are given TxDOT VDI accounts, they use Contractor-managed devices and keep TxDOT data on TxDOT systems |
| 4.12 Health and Safety Code | The Work is a software service; if it ever includes the purchase or lease of computer equipment, we comply with Health and Safety Code Chapter 361, Subchapter Y and 30 TAC Chapter 328 (4.12(a)), and of covered television equipment, with Chapter 361, Subchapter Z (4.12(b)) |
| 5 Artificial Intelligence | No AI beyond what Section 10 lists; TxDOT data is not used to train or improve AI models (5.7). Our full response to 5.1–5.7 is in Section 10. |

## SOW 4 – Definitions of terms and acronyms

We accept the definitions in SOW 4.1–4.7. Two of them set work we plan for:
- **4.1 ATO.** TxDOT ITD InfoSec's Authorization to Operate is needed before go-live. We provide the evidence
  ITD InfoSec asks for (the security evidence pack, Security Questionnaire, data flow diagrams and SOC
  reports in SOW 3), and the plan allows time for the review before go-live (Assumption A8).
- **4.2 CAB.** The platform is accessed by TxDOT personnel and uses TxDOT data, so it "may be subject to
  review and approval by the ITD Change Advisory Board". We submit the initial deployment and later
  releases for CAB review when it applies (SOW 1.5.2).
- **4.3, 4.5, 4.6.** The Contract is the Purchase Order or Blanket Purchase Order. Our PM and POC are named
  in "Project management and staffing" above.
- **4.4, 4.7.** We comply with the Fair Labor Standards Act (FLSA) for everyone we employ on the Contract,
  as with the other laws in SOW 5. TxDOT is the Texas Department of Transportation.

## SOW 5 – Applicable laws and standards

We provide the services in accordance with all applicable federal, state and local laws, standards and
regulations, including the two named in SOW 5:
- **5.1** "Title 49 CFR Subtitle A – Office of the Secretary of Transportation, Parts 1-99, including any
  amendments."
- **5.2** "CFR Part 200 Uniform Administrative Requirements, Cost Principles and Audit Requirements for
  Federal Awards", including any amendments.

We also comply with the laws listed in IRSR 4.6, including 1 TAC Chapters 206, 213, 219 and 477.

## SOW 6 – Pricing

All charges are those in our Price Schedule (Section 3), and nothing is charged outside it. Standard
training and documentation carry no additional charge (SOW 2).

## SOW 7 – Additional invoicing instructions

Our phases are built to end in deliverables TxDOT can review, so the invoicing rules fit the plan:
- Before each invoice we email the designated TxDOT representative the documentation that validates it (7.1):
  the hosting, maintenance or support service dates (7.1.1), or the Project Deliverable Review Summary Form
  (PDRSF) for a deliverable (7.1.2).
- A deliverable is invoiced only after TxDOT approves it and sends the signed PDRSF (7.1.3), and the signed
  PDRSF is attached to that invoice (7.2).
- An invoice that needs correction is resubmitted with the same invoice number and clearly marked
  "corrected" (7.3).

## SOW 8 – Contract remedies

We acknowledge that TxDOT may require liquidated damages "not to exceed 10% of the total price for the line
item", that any line item more than 15 calendar days late incurs them, and that delays caused by factors
outside the vendor's control are exempt. Damages may be repaid by discounts, credits, refunds or waived fees
(8.1).

How our plan keeps line items on time:
- Every deliverable has a due date in the dated plan, and the status report shows any risk to it early.
- Each TxDOT input a deliverable depends on (data, business rules, pilot users, approvals) is listed in the
  plan with its date, so a dependency outside our control is visible when it arises, not after.
- A delay we foresee is raised in writing with a recovery plan before the due date.

## SOW 9 – Contract administration

- We work with TxDOT purchasing staff on the contractual business relationship and with the contract
  manager on the day-to-day work.
- **9.1** No change to the work, whether TxDOT or we propose it, is carried out until a Purchase Order
  Change Notice is signed by the authorized TxDOT purchasing agent.
- **9.2** We understand that the contract manager "does not have any express or implied authority to vary
  the terms of the contract". Any request that would vary the terms is routed to purchasing.
- **9.2.1–9.2.3** We give the contract manager the status reports and plan above to monitor progress and
  performance, invoices with their PDRSF for payment approval, and a meeting whenever needed to review
  progress, discuss problems and agree action.
- **9.2.4** Access to TxDOT facilities, systems and staff is requested through the contract manager, and
  only for people who have met IRSR 4.4 and 4.8.
- **9.2.5** We also work with the contract manager on any other area the State of Texas Procurement and
  Contract Management Guide (version 4.0) identifies, providing the records and information requested.
