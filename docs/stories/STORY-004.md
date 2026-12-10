# STORY-004 — Integrate TxDOT financial systems for debt management

As a financial officer, I want to integrate TxDOT financial systems, so that I can manage debt records and ensure compliance with business rules.

**Release:** r0 · Foundation (weeks 1–4)
**Owner:** Financial Officer
**Blocked by:** nothing — you can start this now

## The requirement this satisfies

- **REQ-006** (Constraint, must) — The system must integrate with existing TxDOT financial systems for seamless data exchange.
- **REQ-016** (Functional, must) — The system must perform all required debt-management functions in accordance with TxDOT business rules.

## How to build it

Ensure integration endpoints are configured for TxDOT systems. Validate data synchronization and error handling.

## Failure paths you must handle

- Integration endpoint unavailable
- Data mismatch during sync
- Authentication failure
- Network timeout
- Unexpected data format

## Where this fits

**Runs headless:** TxDOT integration job — no page shows this; it is background work.

## Acceptance — your stop condition

Tick each box as it genuinely passes. This file is yours — the platform reads
the same criteria out of `.colaberry/progress.json`, which Claude Code keeps in
step (see the managed block in CLAUDE.md). Ticking something you have not
actually met only misleads you.

- [x] Given the TxDOT financial systems are available, when I initiate integration, then the system should connect and synchronize debt data.
- [x] Given a failure in integration, when I check the logs, then I should see detailed error messages.
- [x] Trust: The system logs all integration attempts with timestamps and outcomes.

When every box above is ticked, stop and show the demo.
