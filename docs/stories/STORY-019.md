# STORY-019 — Provide a purpose-built debt management platform

As a debt manager, I want a purpose-built debt management platform, so that I can manage all debt obligations effectively.

**Release:** r2 · Full build-out (weeks 6–20)
**Owner:** Debt Manager
**Blocked by:** STORY-010

## The requirement this satisfies

- **REQ-013** (Functional, must) — The system must provide a purpose-built debt management platform that serves as the system of record for all debt obligations.

## How to build it

Develop a centralized platform for debt obligation management. Ensure accurate record-keeping and update mechanisms.

## Failure paths you must handle

- Debt obligation not recorded
- Update not reflected
- System of record inconsistency
- User unable to access platform
- Audit trail missing

## Where this fits

**Workspace:** Debt management platform · manage obligations

## Acceptance — your stop condition

Tick each box as it genuinely passes. This file is yours — the platform reads
the same criteria out of `.colaberry/progress.json`, which Claude Code keeps in
step (see the managed block in CLAUDE.md). Ticking something you have not
actually met only misleads you.

- [x] Given a debt obligation, when I enter it into the platform, then it should be recorded as the system of record.
- [x] Given an update to a debt obligation, when I make changes, then the system should reflect them accurately.
- [x] Trust: The system logs all debt obligation entries and updates with user and timestamp.

When every box above is ticked, stop and show the demo.
