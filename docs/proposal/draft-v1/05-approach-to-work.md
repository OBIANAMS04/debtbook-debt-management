# Section 5 – Approach to Work

Response to TxDOT Solicitation No. 601440000054425, DebtBook's-Debt Management · Respondent: Colaberry ·
DRAFT v1 / NOT FOR SUBMISSION

> RFO §13, Section 5: "The description must clearly demonstrate how Respondent will meet each requirement
> set forth in the Statement of Work, addressing the requirements in the order in which they appear in the
> Statement of Work." This section is scored at 80 of 100 points (RFO §14.2.3, Table 1).

## Our approach in one paragraph

[PLACEHOLDER: N-01 bid strategy. This paragraph names the debt-management platform we propose, and
whether Colaberry delivers it as prime with its own platform or with a partner whose primary commercial
offering is municipal debt administration (SOW 1.6.7).]

Whichever platform is chosen, our delivery approach is the same, and we have already shown it working in
a demo on sample data:
- **One system of record for every TxDOT debt obligation.**
- **Continuing-disclosure filings that cannot be missed silently.**
- **Accounting schedules generated, not retyped.**
- **Forecasts that a person reviews before anyone relies on them.**

The demo shows one sample day in TxDOT's debt book: the Series 2020B case file, an overdue disclosure
notice, and an AI risk rating held until the debt manager accepts or overrides it. Demo:
https://obianams04.github.io/debtbook-debt-management/demo/ . Every person and figure in it is sample data,
and it is not connected to any TxDOT system.

---

## SOW 1 – Requirements (scope)

SOW 1 asks for a fully functional debt-management SaaS "and all associated services": implementation,
configuration, licences, user training, maintenance and support, kept "operational, secure, and updated".

**Our response.** We provide all of these as one engagement under one accountable lead.
- [PLACEHOLDER: N-02 engagement lead name and role.]
- The phases are: Confirm → Configure → Migrate and validate → Pilot → Go-live → Support.
- Each phase ends at the acceptance checks in SOW 1.7, so TxDOT accepts against its own criteria, not ours.

## SOW 1.1 – Functional specifications

TxDOT requires a **purpose-built debt management platform**, cloud-based. ERP, budgeting, capital
planning, infrastructure, procurement and general financial systems are excluded as substitutes. It must
do four things:
- centralize every outstanding debt obligation;
- manage municipal bond issuances;
- track payment schedules;
- automate reporting and support required disclosures.

**Our response.**
- **Purpose-built and cloud-based.** [PLACEHOLDER: N-01 platform name, and a statement from its publisher
  that it is purpose-built for municipal debt administration and delivered as SaaS.] It is not an ERP or
  general financial system.
- **The obligation is the centre of the data model.** Each debt obligation links its bond issue, payment
  schedule, disclosure agreements, accounting entries and forecasts.
  - We modelled this as 16 entities with 100 fields; it is approved and published as
    command-center/data-model.json in our repository.
  - The demo's case file shows all of it for one obligation on one page.
- **Bond issuances, payment schedules, reporting and disclosures** are handled in SOW 1.6.7–1.6.10 below,
  each with the acceptance check that proves it (SOW 1.7.7–1.7.10).

## SOW 1.2 – Installation and configuration

The vendor performs all installation, setup and configuration, and delivers a product that is "piloted,
tested and … fully functional for TxDOT users", including reports.

**Our response.**
1. **Confirm (weeks 1–2).**
   - Workshops with TxDOT's debt team turn TxDOT's business rules into a written configuration record:
     roles, approval steps, report formats and reminder rules.
   - TxDOT signs off that record before anything is configured.
2. **Configure (weeks 3–6).** We set up roles and permissions, workflows, report templates and
   disclosure reminders from that record. Every setting can be traced back to a line in it.
3. **Pilot (weeks 7–10).**
   - A named TxDOT pilot group runs real tasks on migrated data: record a payment, file a disclosure,
     produce the period's accounting schedule, run a forecast.
   - Defects are logged, fixed and re-tested.
   - [PLACEHOLDER: N-03 week numbers to be confirmed against the platform's standard implementation plan.]

## SOW 1.3 – System requirements

The vendor must specify how the system is delivered and accessed.

**Our response.**
- [PLACEHOLDER: N-04 delivery method, supported browsers, login method and hosting region, from the
  platform publisher.]
- Our demo already assumes TxDOT staff sign in through TxDOT identity management, and that every
  connection to a TxDOT system uses a secure channel. This is the behaviour we will configure (see SOW 3
  and the security exhibit).

## SOW 1.4 – Warranty

The vendor must state the publisher's standard warranty.

**Our response.** [PLACEHOLDER: N-05 the publisher's standard warranty, quoted from its terms. TxDOT
must not be asked to sign it as a separate agreement (Solicitation T&Cs III.06(d)).]

## SOW 1.5 – Maintenance and support (1.5.1–1.5.3)

**Our response.**
- **1.5.1 Standard maintenance and support** for the full Contract Term.
  [PLACEHOLDER: N-06 support hours, channels and response times, from the publisher's SLA.]
- **1.5.2 Patching and upgrades** follow the agreed process. Releases are announced in advance and go
  through TxDOT's Change Advisory Board when it applies (SOW 4.2, CAB). No change reaches TxDOT users
  untested.
- **1.5.3 Support documentation** (user guides, administrator guides, FAQs and release notes) is kept
  current and specific to TxDOT's configuration (see 1.6.4).

## SOW 1.6 – Deliverables

| SOW | Deliverable | How we deliver it | How TxDOT checks it |
|---|---|---|---|
| 1.6.1 | Fully configured, production-ready SaaS platform | Configure phase, from the signed configuration record | 1.7.3, 1.7.6 |
| 1.6.2 | Import and validation of TxDOT's existing debt data | Field-by-field mapping, test loads, then a reconciliation report: every obligation, principal and payment total matched against TxDOT's source before go-live | 1.7.2 |
| 1.6.3 | Debt-management workflows, debt … deployment | Workflows for recording, approving, filing and reporting, each with a named TxDOT role | 1.7.1, 1.7.3 |
| 1.6.4 | Complete, current documentation | TxDOT-specific guides, kept current with each release | 1.7.6 |
| 1.6.5 | Initial training for TxDOT end users | See SOW 2.1–2.3 | 2.1–2.3 |
| 1.6.6 | Ongoing maintenance and support | See SOW 1.5 | 1.7.4 |

### 1.6.7 – Specialized debt portfolio management

The platform must be "the system of record for all debt obligations, including bonds, notes, loans,
debt service schedules, amortization schedules, refunding transactions, and associated documentation".
The vendor's "primary commercial offering [must] include municipal debt administration as a core function".

**Our response.**
- Every obligation type in that list is a record type, with its schedules and documents attached.
- Refunding transactions link the old series to the new one, so history is never overwritten.
- **Demonstrated:** the demo's Series 2020B case file shows the obligation, its payment schedule, its
  disclosure filings, accounting entries and forecast together. Each row opens one level down.
- [PLACEHOLDER: N-01 the vendor-qualification statement for "primary commercial offering".]

### 1.6.8 – Continuing disclosure compliance management

Native tracking of disclosure agreements, filing schedules, automated reminders, workflow assignments,
filing status and audit history.

**Our response.**
- Each disclosure agreement creates its filing schedule.
- Reminders go to the assigned person ahead of each due date.
- A missed date turns the filing **overdue** and escalates it, rather than going quiet.
- Every status change is kept in the audit history.
- **Demonstrated:** the demo shows an overdue event notice ("Not filed") raised on the morning it fell
  due, with its owner and its history.

### 1.6.9 – Debt accounting and debt reporting

Automated debt accounting schedules, GASB-compliant reporting support, debt-service reporting, and
audit-support documentation for annual financial reporting.

**Our response.**
- Accounting schedule entries are generated from the payment schedules, not retyped.
- Each entry carries the obligation and period it came from, so an auditor can trace any figure back to
  its source record.
- [PLACEHOLDER: N-07 the platform's GASB reporting outputs, named from the publisher's documentation.]

### 1.6.10 – Debt forecasting, refunding analysis, affordability, issuance planning, portfolio optimization

Long-range debt-service forecasting, debt-capacity analysis, interest projections, maturity schedules and
refinancing impact.

**Our response.**
- Forecasts are computed from current and historical records in the system of record.
- Where AI assists, for example a risk rating that feeds a forecast, its output is a **proposal**. It is
  released only after a TxDOT debt manager accepts or overrides it, and the override is recorded.
  See Section 10, AI Explanation.
- **Demonstrated:** in the demo the 2027 forecast for Series 2020B is held for review until the debt
  manager accepts or overrides the AI risk rating.

## SOW 1.7 – Acceptance criteria

We propose to meet each acceptance check with a written test, run with TxDOT in the pilot and signed off
by TxDOT:

| SOW | Check | Our evidence |
|---|---|---|
| 1.7.1 | Functional validation: all required functions per TxDOT business rules | Test script per configuration-record rule; pass or fail recorded |
| 1.7.2 | Data accuracy and integrity | Reconciliation report: counts and totals match TxDOT's source, exceptions resolved |
| 1.7.3 | Configuration completion: workflows, permissions, roles, reports, dashboards, alerts, rules | Checklist generated from the configuration record, each item demonstrated |
| 1.7.4 | Performance and availability | [PLACEHOLDER: N-06 the publisher's SLA figures] measured over the pilot |
| 1.7.5 | Security and compliance verification | Evidence pack against the security exhibit (encryption, access, SOC reports) |
| 1.7.6 | Final go-live approval | TxDOT's written approval; nothing goes live before it |
| 1.7.7 | Debt portfolio administration | Lifecycle walk-through: issuance → schedules → refunding → maturity → history |
| 1.7.8 | Continuing disclosure | Filing schedule, reminder, overdue escalation and audit trail shown on real agreements |
| 1.7.9 | Debt accounting | Period schedule generated and traced to source records |
| 1.7.10 | Forecasting | Forecast and refunding scenario run on migrated data, reviewed by a TxDOT debt manager |

## SOW 2 – Training (2.1–2.3)

**Our response.**
- **2.1** A training plan covering each TxDOT role (debt manager, approver, administrator, auditor
  read-only), with goals and timing. It is presented to TxDOT for approval.
- **2.2** A TxDOT-specific curriculum built on TxDOT's own configuration and examples, not a generic
  product course.
- **2.3** Train-the-trainer sessions so TxDOT keeps the skill in-house, plus end-user sessions.
  [PLACEHOLDER: N-08 number of sessions and attendees, which depends on the line items in the Price
  Schedule.]

The RFO states that training travel and out-of-pocket costs are not charged.

## SOW 3 – Additional IT requirements, including 3.1 Artificial Intelligence

**Our response.**
- We comply with the Information Resources and Security Requirements exhibit. In summary:
  - data stays classified and encrypted at rest and in transit;
  - data dictionaries and flow diagrams are maintained;
  - data is transferred back to TxDOT in an approved format and sanitized at contract end;
  - incidents are reported immediately;
  - the system meets the accessibility requirements;
  - no prohibited technologies are used.
- [PLACEHOLDER: N-09 SOC 1 Type 2 and SOC 2 Type 2 report availability from the publisher; TX-RAMP status
  if TxDOT determines it applies.]
- AI use is described in full in Section 10. TxDOT data is not used to train AI models.
