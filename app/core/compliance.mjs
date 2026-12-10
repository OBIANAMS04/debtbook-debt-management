// STORY-007 — Compliance audit and reporting (REQ-004).
//
// generateComplianceReport runs a set of checks over the period and stores the report:
//   audit-trail     every record created or changed in the system has its audit entry (and the last change is audited);
//                   entries carry who/when/what; a period with no entries at all is flagged as missing audit data
//   disclosures     continuing-disclosure filings that are overdue
//   reviews         AI (rules-based stand-in) results still waiting on a person
//   access          refused requests, breach alerts and open lockouts (STORY-006)
//   transmission    TxDOT transmissions that went out without encryption (STORY-006)
//   integration     TxDOT integration failures in the period
// Missing audit data is FLAGGED on the report (status "data-missing"), never papered over. A check that cannot run is
// reported as failed on the report, not dropped. The report carries a SHA-256 digest of the audit entries it reviewed, so a
// later change to them is detectable. Every generation (and every refusal) is logged with timestamp and user id.
// Working in the demo, not in production.

import { authorize, auditBatch, logAudit } from './context.mjs';
import { ValidationError } from './errors.mjs';
import { nextId } from './store.mjs';
import { isIsoDate, localDay, addDays, stableJson } from './util.mjs';
import { sha256Hex, SECURITY_RECORD } from './security.mjs';

export const REVIEW_SLA_DAYS = 7;
const REQUIRED_AUDIT_FIELDS = ['id', 'at', 'actorId', 'action', 'recordType', 'summary'];
/** Collections whose every record must be named by at least one audit entry. */
const AUDITED_COLLECTIONS = [
  ['payments', 'Payment'],
  ['updates', 'System update'],
  ['supportTickets', 'Support request'],
  ['docFeedback', 'Documentation feedback'],
  ['reports', 'Report'],
  ['assessments', 'Risk assessment'],
  ['financialReports', 'Financial report'],
  ['reminders', 'Disclosure reminder'],
  ['forecasts', 'Forecast'],
  ['complianceReports', 'Compliance report'],
  ['analyticsRuns', 'Advanced analytics'],
  ['scores', 'Proposal score'],
  ['tieResolutions', 'Tie resolution'],
  ['forecastAnalyses', 'Forecast analysis'],
  ['lifecycleEvents', 'Debt lifecycle event'],
  ['trainingSessions', 'Training session'],
  ['trainingNotices', 'Training notice'],
  ['knowledgeChecks', 'Knowledge check'],
  ['auditPacks', 'Audit preparation pack'],
  ['accountingRuns', 'Accounting schedule run'],
  ['gasbReports', 'GASB report'],
  ['disclosureReminders', 'Disclosure reminder'],
  ['disclosureEvents', 'Disclosure event'],
  ['obligationRegister', 'System-of-record entry'],
];

const day = (iso) => (iso ? iso.slice(0, 10) : null);

/** The checks. Each gets { store data, period } and returns { status, detail, items }. Exported so they are inspectable. */
export const COMPLIANCE_CHECKS = [
  {
    id: 'audit-trail',
    label: 'Audit trail completeness',
    run: ({ audit, inPeriod, data, period }) => {
      const items = [];
      // An entry records a record when it describes something that happened to it (ok, alert or failed) — refusals and
      // rejections describe attempts that changed nothing.
      const records = audit.filter((e) => e.recordId && e.outcome !== 'refused' && e.outcome !== 'rejected');
      const named = new Set(records.map((e) => e.recordId));
      const lastAudited = new Map();
      for (const e of records) lastAudited.set(e.recordId, e.at > (lastAudited.get(e.recordId) ?? '') ? e.at : lastAudited.get(e.recordId));
      for (const d of data.debts) {
        const ids = [d.id, ...data.payments.filter((p) => p.debtId === d.id).map((p) => p.id)];
        const last = ids.map((id) => lastAudited.get(id) ?? '').sort().at(-1);
        if (d.createdAt && !ids.some((id) => named.has(id))) items.push(`Debt ${d.id} (${d.name}) was created ${day(d.createdAt)} but no audit entry records it.`);
        else if (d.updatedAt && (!last || last < d.updatedAt)) items.push(`Debt ${d.id} (${d.name}) was changed ${d.updatedAt.replace('T', ' ').slice(0, 16)} UTC (version ${d.version}) but the change has no audit entry.`);
      }
      for (const [collection, label] of AUDITED_COLLECTIONS) {
        for (const r of data[collection] ?? []) if (!named.has(r.id)) items.push(`${label} ${r.id} has no audit entry.`);
      }
      for (const e of inPeriod) {
        const missing = REQUIRED_AUDIT_FIELDS.filter((f) => e[f] == null || e[f] === '');
        if (missing.length) items.push(`Audit entry ${e.id ?? '(no id)'} is missing ${missing.join(', ')}.`);
      }
      if (!inPeriod.length) items.push(`No audit entries were recorded between ${period.start} and ${period.end}: the audit trail for this period is missing.`);
      return items.length
        ? { status: 'data-missing', detail: `${items.length} gap(s) in the audit data`, items }
        : { status: 'pass', detail: `${inPeriod.length} entries in the period, every created or changed record has its audit entry`, items };
    },
  },
  {
    id: 'disclosures',
    label: 'Continuing-disclosure filings',
    run: ({ data, asOf }) => {
      const overdue = data.disclosures.filter((f) => f.status === 'overdue' || (!f.filedOn && f.dueDate < asOf));
      return overdue.length
        ? { status: 'finding', detail: `${overdue.length} filing(s) overdue`, items: overdue.map((f) => `${f.filingType} for ${f.debtId}${f.bondId ? ` (${f.bondId})` : ''} was due ${f.dueDate} and is not filed.`) }
        : { status: 'pass', detail: `${data.disclosures.length} filing(s), none overdue`, items: [] };
    },
  },
  {
    id: 'reviews',
    label: 'Human review of AI-assisted results',
    run: ({ data, asOf }) => {
      const waiting = [
        ...data.assessments.filter((a) => a.status === 'assessed' && a.reviewStatus === 'awaiting review').map((a) => ({ what: `Risk rating ${a.id} for ${a.debtId}`, since: day(a.runAt) })),
        ...(data.forecasts ?? []).filter((f) => f.reviewStatus === 'held for review').map((f) => ({ what: `Forecast ${f.id}`, since: day(f.generatedAt) })),
      ];
      const late = waiting.filter((w) => w.since && addDays(w.since, REVIEW_SLA_DAYS) < asOf);
      if (late.length) return { status: 'finding', detail: `${late.length} result(s) waiting more than ${REVIEW_SLA_DAYS} days for a person`, items: late.map((w) => `${w.what} has waited since ${w.since}.`) };
      return { status: 'pass', detail: waiting.length ? `${waiting.length} result(s) waiting for a person, all inside ${REVIEW_SLA_DAYS} days` : 'Nothing waiting for review', items: [] };
    },
  },
  {
    id: 'access',
    label: 'Access control and security events',
    run: ({ inPeriod, data }) => {
      const refused = inPeriod.filter((e) => e.outcome === 'refused');
      const alerts = inPeriod.filter((e) => e.recordType === SECURITY_RECORD && e.outcome === 'alert');
      const open = (data.lockouts ?? []).filter((l) => !l.clearedAt);
      const items = [...alerts.map((e) => `${day(e.at)}: ${e.summary}`), ...open.map((l) => `Account ${l.id} is still locked (${l.reason}).`)];
      return items.length
        ? { status: 'finding', detail: `${alerts.length} breach alert(s), ${open.length} open lockout(s), ${refused.length} refused request(s)`, items }
        : { status: 'pass', detail: `${refused.length} refused request(s) in the period, all denied with nothing shown; no breach alerts`, items: [] };
    },
  },
  {
    id: 'transmission',
    label: 'Encrypted transmission to TxDOT',
    run: ({ inPeriod }) => {
      const sent = inPeriod.filter((e) => e.recordType === 'TxDOT integration' && e.details?.attempt && e.outcome === 'ok');
      const plain = sent.filter((e) => !e.details?.encryption);
      return plain.length
        ? { status: 'finding', detail: `${plain.length} of ${sent.length} accepted transmission(s) were not encrypted`, items: plain.map((e) => `${day(e.at)}: ${e.recordId} sent without encryption.`) }
        : { status: 'pass', detail: sent.length ? `All ${sent.length} accepted transmission(s) encrypted` : 'No transmissions in the period', items: [] };
    },
  },
  {
    id: 'integration',
    label: 'TxDOT integration failures',
    run: ({ inPeriod }) => {
      const failed = inPeriod.filter((e) => e.recordType === 'TxDOT integration' && e.outcome === 'failed' && !e.details?.attempt);
      return failed.length
        ? { status: 'finding', detail: `${failed.length} failed job(s) or record(s)`, items: failed.map((e) => `${day(e.at)}: ${e.summary}`) }
        : { status: 'pass', detail: 'No failed integration jobs in the period', items: [] };
    },
  },
];

/**
 * Generates and stores a compliance report for the period. Auditor or administrator only.
 * Async because the audit digest is a real SHA-256 (WebCrypto).
 */
export async function generateComplianceReport(ctx, actorId, { periodStart, periodEnd, asOf = null, checks = COMPLIANCE_CHECKS } = {}) {
  const actor = authorize(ctx, actorId, 'audit.conduct', { action: 'generate', recordType: 'Compliance report' });
  const today = asOf ?? localDay(ctx.now());
  const errors = [];
  if (!isIsoDate(periodStart)) errors.push({ field: 'periodStart', message: 'period start must be a real date (YYYY-MM-DD)' });
  if (!isIsoDate(periodEnd)) errors.push({ field: 'periodEnd', message: 'period end must be a real date (YYYY-MM-DD)' });
  if (!errors.length && periodEnd < periodStart) errors.push({ field: 'periodEnd', message: 'period end must be on or after the period start' });
  if (errors.length) {
    logAudit(ctx, actorId, { action: 'generate', recordType: 'Compliance report', outcome: 'rejected', summary: `Rejected: ${errors.map((e) => e.message).join('; ')}. No report was generated.` });
    throw new ValidationError('Compliance report not generated', errors);
  }
  const period = { start: periodStart, end: periodEnd };
  const audit = ctx.store.read('audit');
  const inPeriod = audit.filter((e) => day(e.at) >= periodStart && day(e.at) <= periodEnd);
  const data = Object.fromEntries([...new Set(['debts', 'payments', ...AUDITED_COLLECTIONS.map(([c]) => c), 'disclosures', 'lockouts'])].map((c) => [c, ctx.store.read(c)]));
  const results = checks.map((c) => {
    try {
      const out = c.run({ audit, inPeriod, data, period, asOf: today });
      if (!out || !out.status) throw new Error('the check returned no result');
      return { id: c.id, label: c.label, ...out };
    } catch (err) {
      // A check that cannot run is reported on the report as failed — never dropped, never shown as a pass.
      return { id: c.id, label: c.label, status: 'failed', detail: `This check could not run: ${err.message}`, items: [] };
    }
  });
  const ordered = [...inPeriod].sort((a, b) => (a.at === b.at ? a.id.localeCompare(b.id) : a.at.localeCompare(b.at)));
  const auditDigest = await sha256Hex(stableJson(ordered));
  const flags = results.filter((r) => r.status === 'data-missing').flatMap((r) => r.items);
  const status = results.some((r) => r.status === 'failed') ? 'incomplete' : flags.length ? 'data-missing' : results.some((r) => r.status === 'finding') ? 'findings' : 'compliant';
  const at = ctx.now().toISOString();
  const record = {
    id: nextId(ctx.store.read('complianceReports'), 'cr-', 4),
    title: `Compliance audit, ${periodStart} to ${periodEnd}`,
    periodStart,
    periodEnd,
    asOf: today,
    generatedAt: at,
    generatedBy: { id: actorId, name: actor.display_name, role: actor.role },
    status,
    checks: results,
    flags,
    entriesReviewed: inPeriod.length,
    auditDigest,
  };
  const batch = auditBatch(ctx, actorId);
  batch.add({
    action: 'generate',
    recordType: 'Compliance report',
    recordId: record.id,
    outcome: status === 'incomplete' ? 'failed' : flags.length ? 'alert' : 'ok',
    summary: `Compliance report "${record.title}" generated by ${actor.display_name} (${actorId}): ${status}; ${results.filter((r) => r.status === 'pass').length} of ${results.length} checks passed${flags.length ? `; ${flags.length} missing-audit-data flag(s)` : ''}`,
    after: { status, flags: flags.length, entriesReviewed: inPeriod.length, auditDigest },
    details: { generatedBy: record.generatedBy, period },
  });
  ctx.store.write([{ collection: 'complianceReports', record }, ...batch.ops]);
  return record;
}

/** Recomputes the digest of a report's period and says whether the audit entries are unchanged since it was generated. */
export async function verifyComplianceDigest(ctx, report) {
  const inPeriod = ctx.store
    .read('audit')
    .filter((e) => day(e.at) >= report.periodStart && day(e.at) <= report.periodEnd && e.at <= report.generatedAt)
    .filter((e) => !(e.recordType === 'Compliance report' && e.recordId === report.id));
  const ordered = inPeriod.sort((a, b) => (a.at === b.at ? a.id.localeCompare(b.id) : a.at.localeCompare(b.at)));
  return (await sha256Hex(stableJson(ordered))) === report.auditDigest;
}
