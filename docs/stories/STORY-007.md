# STORY-007 — Compliance audit and reporting

As a compliance officer, I want to conduct audits so that the system adheres to contract terms and security standards.

**Release:** r2 · Full build-out (weeks 6–20)
**Owner:** Compliance Officer
**Blocked by:** STORY-006

## The requirement this satisfies

- **REQ-004** (Safety, must) — The system must implement security measures to protect sensitive financial data and ensure compliance with contract terms.

## How to build it

Develop audit reporting features in the Compliance Module. Ensure all compliance data is accessible for audits.

## Failure paths you must handle

- Audit report generation failure
- Data access errors
- Unauthorized audit access

## Where this fits

**Workspace:** Compliance Dashboard · conduct audit

## Acceptance — your stop condition

Tick each box as it genuinely passes. This file is yours — the platform reads
the same criteria out of `.colaberry/progress.json`, which Claude Code keeps in
step (see the managed block in CLAUDE.md). Ticking something you have not
actually met only misleads you.

- [ ] Given an audit request, when it is initiated, then the system generates a compliance report.
- [ ] Given missing audit data, when a report is generated, then the system flags the issue.
- [ ] Trust: Audit reports are logged with timestamps and user IDs.

When every box above is ticked, stop and show the demo.
