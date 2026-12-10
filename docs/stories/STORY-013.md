# STORY-013 — Manage municipal bond issuances and disclosures

As a bond manager, I want tools to manage municipal bond issuances, track payment schedules, and automate disclosures, so that I can ensure compliance and transparency.

**Release:** r0 · Foundation (weeks 1–4)
**Owner:** Bond Manager
**Blocked by:** nothing — you can start this now

## The requirement this satisfies

- **REQ-009** (Functional, must) — The system must provide tools for managing municipal bond issuances, tracking payment schedules, automating financial reporting, and supporting required disclosures.

## How to build it

Develop interfaces for bond issuance entry and payment scheduling. Implement automated reporting triggers.

## Failure paths you must handle

- Incorrect bond details entered
- Payment schedule not generated
- Reporting automation fails
- Disclosure reminders not sent
- Audit log not updated

## Where this fits

**Workspace:** Bond management dashboard · manage bonds

## Acceptance — your stop condition

Tick each box as it genuinely passes. This file is yours — the platform reads
the same criteria out of `.colaberry/progress.json`, which Claude Code keeps in
step (see the managed block in CLAUDE.md). Ticking something you have not
actually met only misleads you.

- [x] Given a new bond issuance, when I enter the details, then the system should track and schedule payments.
- [x] Given a scheduled payment, when it is due, then the system should automate the financial reporting.
- [x] Trust: The system logs all bond issuance and payment activities with audit history.

When every box above is ticked, stop and show the demo.
