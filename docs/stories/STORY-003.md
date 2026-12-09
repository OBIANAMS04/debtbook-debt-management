# STORY-003 — Basic reporting and dashboard setup

As a financial officer, I want basic reporting capabilities so that I can visualize debt metrics.

**Release:** r0 · Foundation (weeks 1–4)
**Owner:** Financial Officer
**Blocked by:** nothing — you can start this now

## The requirement this satisfies

- **REQ-003** (Functional, must) — The system must provide dashboards for visualizing key metrics and trends in debt management performance.

## How to build it

Develop basic reporting features in the Reporting Module. Set up initial dashboards for key metrics.

## Failure paths you must handle

- Report generation failure
- Data retrieval errors
- Unauthorized report access

## Where this fits

**Workspace:** Reporting Dashboard · generate report

## Acceptance — your stop condition

Tick each box as it genuinely passes. This file is yours — the platform reads
the same criteria out of `.colaberry/progress.json`, which Claude Code keeps in
step (see the managed block in CLAUDE.md). Ticking something you have not
actually met only misleads you.

- [ ] Given debt data, when I generate a report, then the system displays key metrics.
- [ ] Given no data, when I generate a report, then the system indicates no data available.
- [ ] Trust: Report generation is logged with user details.

When every box above is ticked, stop and show the demo.
