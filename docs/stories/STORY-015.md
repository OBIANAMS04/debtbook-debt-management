# STORY-015 — Automate debt accounting schedules and GASB reporting

As an accountant, I want automated debt accounting schedules and GASB-compliant reporting, so that I can ensure accurate financial reporting.

**Release:** r2 · Full build-out (weeks 6–20)
**Owner:** Accountant
**Blocked by:** STORY-011

## The requirement this satisfies

- **REQ-015** (Functional, must) — The system must provide automated debt accounting schedules and GASB-compliant reporting support.

## How to build it

Develop automation for debt accounting schedules. Ensure GASB compliance in report generation.

## Failure paths you must handle

- Schedule automation fails
- Non-compliance with GASB standards
- Report generation errors
- Data inconsistency
- Audit trail missing

## Where this fits

**Workspace:** Accounting dashboard · generate schedules

## Acceptance — your stop condition

Tick each box as it genuinely passes. This file is yours — the platform reads
the same criteria out of `.colaberry/progress.json`, which Claude Code keeps in
step (see the managed block in CLAUDE.md). Ticking something you have not
actually met only misleads you.

- [ ] Given debt accounting data, when I initiate schedule automation, then the system should generate schedules automatically.
- [ ] Given a GASB reporting requirement, when I generate the report, then it should comply with GASB standards.
- [ ] Trust: The system logs all schedule generations and report outputs with compliance checks.

When every box above is ticked, stop and show the demo.
