# DebtBook guide for the finance analyst role

_Working in the demo on sample data. This guide is generated from the same permission table the system enforces, so it lists exactly what this role can do._

Course: **Reporting, analytics and forecasting** (90 minutes, with a 4-question knowledge check; pass mark 3 of 4).

## What this role can do

- run the risk analysis
- generate reports
- run the TxDOT integration
- run the due-payment job
- record payments
- apply advanced analytics
- evaluate submissions
- run forecasting
- review forecasts
- generate forecasts
- view debt lifecycles
- prepare audit packs
- generate accounting schedules
- generate GASB reports
- view disclosure history
- verify the system of record
- request support
- read documentation

## Your screens

### Debt Management Dashboard (view only)

See every debt record and its payment schedule.

1. Open Debt Management Dashboard.
2. Open a schedule to read its payment lines.

### Debt records management (view only)

Update debt records with accuracy checks, see which records are inconsistent, and produce the audit preparation pack.

1. Open Debt records management to see the accuracy check and the change register.
2. Produce the audit preparation pack for a period (auditors, analysts, debt managers and administrators).

### Accounting dashboard

Automated debt accounting schedules by fiscal year and the GASB long-term debt note support, with each element checked.

1. Generate the accounting schedules for an as-of date; debts with missing or inconsistent data are listed, not guessed.
2. Generate the GASB report and read which elements pass; a failed element says why.

### Disclosure tracking (view only)

Every continuing-disclosure filing with its due date, reminders and full audit history.

1. Open a filing to read its audit history; any gap in it is named.

### Debt management platform (view only)

The system of record: every obligation, its version history (SHA-256 hash chain) and a verification that the book is consistent.

1. Verify the system of record and read any inconsistency it names.

### AI Analytics Dashboard

Run the rules-based risk rating (a transparent stand-in for an AI model) and review each rating.

1. Pick the as-of date and run the analysis.
2. A risk reviewer accepts or overrides each rating; until then it is advisory.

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

### Debt Lifecycle Dashboard (view only)

Follow each debt from planned issuance to close.

1. Open a debt on the lifecycle board to read its stage, position and timeline.

### Forecasting Dashboard

Debt-service forecasts and portfolio analyses (deterministic stand-in for an AI model), held for a second person to review.

1. Run forecasting for an as-of date and horizon.
2. A second person reviews each forecast before it is relied on.

### Scoring Dashboard

Score submissions against the published criteria; resolve ties with a written rationale.

1. Enter a submission and evaluate it.
2. Resolve a tie by naming who ranks first and why.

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

- create and change debt records and payment schedules
- enter bond issuances
- manage security lockouts
- conduct compliance audits
- resolve scoring ties
- manage debt lifecycles
- conduct training or read another role's guide
- record disclosure events
- run disclosure reminders
- register obligations in the system of record
- apply system updates
- respond to support requests
- run the support response check

_Generated by scripts/build-training-docs.mjs from app/core/training.mjs; do not edit by hand._
