# Support and maintenance (STORY-016, REQ-011)

**Status: PROPOSED.** Everything on this page is a proposal for TxDOT to review. Nothing here is a commitment
until TxDOT and the vendor agree it in the contract. The demo (`app/core/maintenance.mjs`, screen
"Support and maintenance") shows the mechanisms working on sample data; it is not a production service.

## 1. Support policy (proposed)

- Anyone who uses the debt book (debt managers, finance analysts, disclosure officers, risk reviewers, auditors,
  administrators) can raise a support request from the "Support and maintenance" screen.
- Each request gets a priority, a response-due time worked out from the priority, and an audit entry naming who
  asked and when. If the request cannot be saved, the person is told it was **not** logged; nothing is lost silently.
- Vendor support staff and TxDOT administrators respond to and resolve requests. Every response and resolution is
  logged with who and when, and whether the first response met its target.
- A scheduled check escalates every request that has passed its target without a response to administrators, once.

## 2. Response targets (proposed, not commitments)

| Priority | Meaning | First response within |
|---|---|---|
| P1 | Critical: the debt book cannot be used | 1 hour |
| P2 | High: a function is failing with no workaround | 4 hours |
| P3 | Normal: a function is failing with a workaround | 24 hours |
| P4 | Low: a question or a request | 72 hours |

The hours are elapsed time in the demo. Business hours, holidays, resolution targets and service credits are for
TxDOT to decide and are not modelled.

## 3. Updates, patches and fixes (proposed procedure)

1. The vendor publishes the update with its version, its notes and the data changes it makes.
2. A change-approval reference is recorded before it is applied. TxDOT's change-approval (CAB) procedure is to be
   agreed; the demo only requires that a reference is given.
3. The update is applied in one all-or-nothing write: every changed record, the new version and the audit entry
   land together, or none of them do. If the data store goes down during the window, nothing is applied and the
   system stays on its old version.
4. Every changed record is checked after the write. If any check fails, the old records are restored (rollback)
   and the system stays on its old version; the failure is logged as an alert.
5. Updates apply in order (an update names the version it needs) and cannot be applied twice.

## 4. FAQ

**How do I know my request was received?** The screen shows its number (for example `st-0001`) and the time a
response is due. The audit log has the entry.

**What happens if nobody answers in time?** The response check marks the request "escalated" and logs an alert for
administrators. When the first response comes, it is recorded as late.

**Can an update break my data?** The demo shows the safeguards: all-or-nothing apply, a check of every changed
record, and rollback on any failed check. A failure drill on the screen lets you see both failure paths.

**Who can apply updates?** Administrators and the scheduled maintenance job. Every other role is refused, and the
refusal is logged.

## 5. Where to read more

- Role guides: `docs/training/` (generated from the permission table the system enforces).
- Audit trail: the "Audit log" screen; record types "System update" and "Support request".
