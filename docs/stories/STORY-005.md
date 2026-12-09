# STORY-005 — Enhance reporting with advanced analytics

As a financial officer, I want advanced analytics in reports so that I can gain deeper insights into debt trends.

**Release:** r2 · Full build-out (weeks 6–20)
**Owner:** Financial Officer
**Blocked by:** STORY-003

## The requirement this satisfies

- **REQ-003** (Functional, must) — The system must provide dashboards for visualizing key metrics and trends in debt management performance.

## How to build it

Enhance reporting module with advanced analytics features. Implement new dashboards for detailed insights.

## Failure paths you must handle

- Analytics processing failure
- Data inconsistency
- Unauthorized analytics access

## Where this fits

**Workspace:** Advanced Reporting Dashboard · apply analytics

## Acceptance — your stop condition

Tick each box as it genuinely passes. This file is yours — the platform reads
the same criteria out of `.colaberry/progress.json`, which Claude Code keeps in
step (see the managed block in CLAUDE.md). Ticking something you have not
actually met only misleads you.

- [ ] Given debt data, when I apply advanced analytics, then the system provides detailed insights.
- [ ] Given incomplete data, when I apply analytics, then the system highlights data gaps.
- [ ] Trust: Advanced analytics usage is logged with user actions.

When every box above is ticked, stop and show the demo.
