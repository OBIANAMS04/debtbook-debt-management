# STORY-010 — Complete lifecycle management of debt obligations

As a debt manager, I want to manage the complete lifecycle of debt obligations so that I can ensure accurate tracking and reporting.

**Release:** r2 · Full build-out (weeks 6–20)
**Owner:** Debt Manager
**Blocked by:** STORY-001

## The requirement this satisfies

- **REQ-018** (Functional, must) — The system must demonstrate complete lifecycle management of debt obligations, including issuance and repayment schedules.

## How to build it

Implement lifecycle management features in the Debt Management Module. Ensure all stages of debt are tracked and logged.

## Failure paths you must handle

- Lifecycle tracking failure
- Data entry errors
- Unauthorized lifecycle access

## Where this fits

**Workspace:** Debt Lifecycle Dashboard · manage lifecycle

## Acceptance — your stop condition

Tick each box as it genuinely passes. This file is yours — the platform reads
the same criteria out of `.colaberry/progress.json`, which Claude Code keeps in
step (see the managed block in CLAUDE.md). Ticking something you have not
actually met only misleads you.

- [ ] Given a new debt issuance, when it is recorded, then the system tracks its lifecycle.
- [ ] Given a debt repayment, when it is scheduled, then the system updates the schedule accurately.
- [ ] Trust: All lifecycle events are logged for audit purposes.

When every box above is ticked, stop and show the demo.
