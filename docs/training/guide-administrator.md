# DebtBook guide for the administrator role

_Working in the demo on sample data. This guide is generated from the same permission table the system enforces, so it lists exactly what this role can do._

Course: **Administration, security and integration** (90 minutes, with a 4-question knowledge check; pass mark 3 of 4).

## What this role can do

- create and change debt records and payment schedules
- generate reports
- run the TxDOT integration
- enter bond issuances
- run the due-payment job
- manage security lockouts
- conduct compliance audits
- apply advanced analytics
- resolve scoring ties
- generate forecasts
- manage debt lifecycles
- view debt lifecycles
- conduct training or read another role's guide
- prepare audit packs
- generate accounting schedules
- generate GASB reports
- view disclosure history
- record disclosure events
- run disclosure reminders
- register obligations in the system of record
- verify the system of record
- apply system updates
- request support
- respond to support requests
- run the support response check
- read documentation

## Your screens

### Debt Management Dashboard

See every debt record and its payment schedule.

1. Open Debt Management Dashboard.
2. Fill in the debt record form; the system tells you exactly what to fix if a value is wrong.
3. Open a schedule to add, change or remove payment lines.

### Debt records management

Update debt records with accuracy checks, see which records are inconsistent, and produce the audit preparation pack.

1. Pick a record, change the fields and save; a stale edit or an inconsistent value is refused with the reason.
2. Produce the audit preparation pack for a period: accuracy, change register, unlogged changes, payments and attempts in one step.

### Accounting dashboard

Automated debt accounting schedules by fiscal year and the GASB long-term debt note support, with each element checked.

1. Generate the accounting schedules for an as-of date; debts with missing or inconsistent data are listed, not guessed.
2. Generate the GASB report and read which elements pass; a failed element says why.

### Disclosure tracking

Every continuing-disclosure filing with its due date, reminders and full audit history.

1. Run the reminder job (it also runs as a scheduled job); reminders that cannot be delivered are listed and retried.
2. Open a filing and record work started, the filing (date and reference) or a note.

### Debt management platform

The system of record: every obligation, its version history (SHA-256 hash chain) and a verification that the book is consistent.

1. Enter a new obligation; it is recorded, read back and confirmed against its hash.
2. Revise an obligation on its current version; the new version joins its chain.
3. Verify the system of record; anything changed outside the platform is named.

### Reporting Dashboard

Generate portfolio reports for a date.

1. Choose the scope and the as-of date.
2. Generate the report; missing data is shown as "No data available", never as zero.

### Advanced Reporting Dashboard

Composition, concentration, maturity ladder, cost, coverage and trend analytics.

1. Choose the scope and the as-of date.
2. Apply analytics; data gaps are listed by debt.

### TxDOT integration job

Send debt records to the TxDOT ledger (a simulated endpoint in the demo), encrypted.

1. Run the integration; each attempt has a timeout and a capped number of retries.
2. Read the attempt log for what was sent and what failed.

### Bond management dashboard

Enter a bond issuance and its debt-service schedule; run the due-payment job.

1. Enter the series, par, coupon, dates and payment frequency.
2. Run the due-payment job to produce report entries and disclosure reminders.

### Debt Lifecycle Dashboard

Follow each debt from planned issuance to close.

1. Open a debt on the lifecycle board.
2. Record its issuance, schedule a repayment, or move it to the next stage.

### Security events

Watch refused requests, breach alerts and encrypted transmissions; clear lockouts.

1. Read the security event log.
2. Clear a lockout once the cause is understood.

### Compliance Dashboard

Conduct a compliance audit for a period and verify a report has not been altered.

1. Pick the period and conduct the audit.
2. Verify the report digest before relying on it.

### Support and maintenance

Ask for support and follow your request against its response target; see which updates and patches are applied. Response targets are proposed terms, not commitments.

1. Open Support and maintenance.
2. Describe the issue and pick its priority; the response-due time is shown at once.
3. Follow the request: the first response, whether it met the target, and the resolution are recorded.

### Documentation portal

Every document with its version, its version history and whether it is complete and up to date; report a section that is out of date.

1. Open Documentation portal; the status at the top says whether the documentation is complete and up to date, and why not.
2. Open a document to read it with its version history.
3. Report a section as outdated; document owners and administrators save a new version that resolves the report.

### Training Portal

Your training sessions, knowledge checks and your role guide.

1. Open your role guide.
2. Take the knowledge check for a session you attended.

### Audit log

Who did what, when, with before and after values; refusals and rejections too.

1. Filter by record type or outcome.

## What this role cannot do

The system refuses these and writes the refusal to the audit log:

- run the risk analysis
- record payments
- evaluate submissions
- run forecasting
- review forecasts

_Generated by scripts/build-training-docs.mjs from app/core/training.mjs; do not edit by hand._
