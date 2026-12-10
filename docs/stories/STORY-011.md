# STORY-011 — Generate debt-service forecasts and analyses

As a financial planner, I want to generate debt-service forecasts so that I can plan future financial strategies.

**Release:** r2 · Full build-out (weeks 6–20)
**Owner:** Financial Planner
**Blocked by:** STORY-009

## The requirement this satisfies

- **REQ-019** (Functional, must) — The system must generate future debt-service forecasts and portfolio-level debt analyses.

## How to build it

Develop forecasting features in the Debt Management Module. Implement tools for detailed financial analyses.

## Failure paths you must handle

- Forecast generation failure
- Data retrieval errors
- Unauthorized forecast access

## Where this fits

**Workspace:** Forecasting Dashboard · generate forecasts

## Acceptance — your stop condition

Tick each box as it genuinely passes. This file is yours — the platform reads
the same criteria out of `.colaberry/progress.json`, which Claude Code keeps in
step (see the managed block in CLAUDE.md). Ticking something you have not
actually met only misleads you.

- [x] Given debt data, when I generate forecasts, then the system provides detailed analyses.
- [x] Given missing data, when forecasts are generated, then the system flags the issue.
- [x] Trust: Forecast generation is logged with user details and timestamps.

When every box above is ticked, stop and show the demo.
