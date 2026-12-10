// STORY-018 — Native continuing disclosure tracking (REQ-014).
//
//   runDisclosureReminders  The reminder job. For every filing not yet filed it works out how close the due date is
//                           (30 days, 7 days, 1 day, overdue) and sends that stage's reminder to every active disclosure
//                           officer, once. Delivery is the in-app notice in the demo (no email is sent). A reminder that
//                           cannot be delivered, or has nobody to go to, is recorded as NOT SENT with the reason, audited as
//                           a failure, and retried on the next run up to 3 attempts; after that administrators are alerted.
//   recordDisclosureEvent   Logs a disclosure event (work started, filed, note) against a filing, with the user and time,
//                           and updates the filing. The event and its audit entries are one all-or-nothing write.
//   disclosureHistory       A filing's audit history: events, reminders and audited changes in time order, plus any gap
//                           (a filed filing with no record of the filing, an event with no audit entry).
// Working in the demo on sample data; filing references are free text (no EMMA connection in the demo).

import { ValidationError, NotFoundError } from './errors.mjs';
import { authorize, auditBatch, logAudit } from './context.mjs';
import { nextId } from './store.mjs';
import { isIsoDate, localDay, addDays } from './util.mjs';

export const FILING_RECORD = 'Disclosure filing';
export const REMINDER_RECORD = 'Disclosure reminder';
export const REMINDER_STAGES = [
  { id: 'due-30', label: 'due within 30 days', within: 30 },
  { id: 'due-7', label: 'due within 7 days', within: 7 },
  { id: 'due-1', label: 'due tomorrow or today', within: 1 },
];
export const MAX_ATTEMPTS = 3;
export const EVENT_KINDS = ['started', 'filed', 'note'];

const daysBetween = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);

/** The stage a filing is in on a day, or null when it is filed or more than 30 days away. */
export function reminderStage(filing, asOf) {
  if (filing.filedOn || filing.status === 'filed') return null;
  const d = daysBetween(asOf, filing.dueDate);
  if (d < 0) return { id: 'overdue', label: `overdue by ${-d} day(s)`, days: d };
  const s = [...REMINDER_STAGES].reverse().find((x) => d <= x.within);
  return s ? { ...s, days: d } : null;
}

/** Default delivery: the in-app notice (the demo sends no email). Swap it to exercise a failed delivery. */
export const inAppDelivery = (reminder) => ({ channel: 'in-app notice (demo)', deliveredTo: reminder.recipients.map((r) => r.id) });

export function runDisclosureReminders(ctx, actorId, { asOf = null, deliver = inAppDelivery } = {}) {
  const actor = authorize(ctx, actorId, 'disclosure.remind', { action: 'remind', recordType: REMINDER_RECORD });
  const day = asOf ?? localDay(ctx.now());
  if (!isIsoDate(day)) {
    logAudit(ctx, actorId, { action: 'remind', recordType: REMINDER_RECORD, outcome: 'rejected', summary: `Rejected: as-of date ${day} is not a real date. No reminders were sent.` });
    throw new ValidationError('Reminders not run', [{ field: 'asOf', message: 'as-of date must be a real date (YYYY-MM-DD)' }]);
  }
  const at = ctx.now().toISOString();
  const officers = ctx.store.read('people').filter((p) => p.role === 'disclosure officer' && p.active);
  const existing = ctx.store.read('disclosureReminders');
  const debts = ctx.store.read('debts');
  const ops = [];
  const b = auditBatch(ctx, actorId);
  const out = [];
  for (const f of ctx.store.read('disclosures')) {
    const stage = reminderStage(f, day);
    if (!stage) continue;
    const id = `dr-${f.id}-${stage.id}`;
    const prior = existing.find((r) => r.id === id);
    if (prior && (prior.status === 'sent' || prior.attempts >= MAX_ATTEMPTS)) { out.push({ ...prior, skipped: true }); continue; }
    const debtName = debts.find((d) => d.id === f.debtId)?.name ?? f.debtId;
    const r = {
      id,
      filingId: f.id,
      stage: stage.id,
      message: `${f.filingType} for ${debtName} is ${stage.label} (due ${f.dueDate}). Status: ${f.status}.`,
      recipients: officers.map((p) => ({ id: p.id, name: p.display_name })),
      attempts: (prior?.attempts ?? 0) + 1,
      lastAttemptAt: at,
      status: 'sent',
      error: null,
      channel: null,
      sentAt: null,
    };
    if (!officers.length) {
      r.status = 'not sent';
      r.error = 'no active disclosure officer to notify';
    } else {
      try {
        const d = deliver(r);
        r.channel = d.channel;
        r.sentAt = at;
      } catch (err) {
        r.status = 'not sent';
        r.error = `delivery failed: ${err.message}`;
      }
    }
    const gaveUp = r.status !== 'sent' && r.attempts >= MAX_ATTEMPTS;
    ops.push({ collection: 'disclosureReminders', record: r });
    b.add({
      action: 'remind',
      recordType: REMINDER_RECORD,
      recordId: r.id,
      outcome: r.status === 'sent' ? 'ok' : 'failed',
      summary: r.status === 'sent' ? `Reminder sent to ${r.recipients.map((x) => x.name).join(', ')}: ${r.message}` : `Reminder NOT sent (attempt ${r.attempts} of ${MAX_ATTEMPTS}): ${r.error}. ${gaveUp ? 'No more attempts; administrators alerted.' : 'It will be retried on the next run.'} ${r.message}`,
      details: { filingId: f.id, stage: stage.id, recipients: r.recipients, attempts: r.attempts },
    });
    if (gaveUp) b.add({ action: 'alert', recordType: REMINDER_RECORD, recordId: r.id, outcome: 'alert', summary: `Administrators: the ${stage.label} reminder for filing ${f.id} could not be delivered after ${MAX_ATTEMPTS} attempts (${r.error}). Notify the disclosure officer another way.` });
    out.push(r);
  }
  const sent = out.filter((r) => !r.skipped && r.status === 'sent').length;
  const failed = out.filter((r) => !r.skipped && r.status !== 'sent').length;
  b.add({ action: 'run', recordType: REMINDER_RECORD, recordId: null, outcome: failed ? 'alert' : 'ok', summary: `Disclosure reminder run as of ${day} by ${actor.display_name}: ${sent} sent, ${failed} not sent, ${out.filter((r) => r.skipped).length} already sent earlier` });
  ctx.store.write([...ops, ...b.ops]);
  return { asOf: day, reminders: out, sent, failed };
}

/** Logs a disclosure event against a filing and updates the filing. */
export function recordDisclosureEvent(ctx, actorId, { filingId, kind, filedOn = null, reference = '', note = '' } = {}) {
  const actor = authorize(ctx, actorId, 'disclosure.manage', { action: kind ?? 'event', recordType: FILING_RECORD, recordId: filingId ?? null });
  const f = filingId ? ctx.store.get('disclosures', filingId) : null;
  if (!f) {
    logAudit(ctx, actorId, { action: kind ?? 'event', recordType: FILING_RECORD, recordId: filingId ?? null, outcome: 'rejected', summary: `Rejected: there is no disclosure filing ${filingId ?? '(none given)'}.` });
    throw new NotFoundError(`There is no disclosure filing ${filingId ?? '(none given)'}.`);
  }
  const today = localDay(ctx.now());
  const errors = [];
  if (!EVENT_KINDS.includes(kind)) errors.push({ field: 'kind', message: `event must be one of ${EVENT_KINDS.join(', ')}` });
  if (f.status === 'filed' && kind !== 'note') errors.push({ field: 'kind', message: `filing ${f.id} was already filed on ${f.filedOn}; only a note can be added` });
  if (kind === 'filed') {
    if (!isIsoDate(filedOn)) errors.push({ field: 'filedOn', message: 'filed date must be a real date (YYYY-MM-DD)' });
    else if (filedOn > today) errors.push({ field: 'filedOn', message: `filed date ${filedOn} is in the future` });
    if (!String(reference).trim()) errors.push({ field: 'reference', message: 'give the filing reference (for example the submission id) so the filing can be traced' });
  }
  if (kind === 'note' && String(note).trim().length < 5) errors.push({ field: 'note', message: 'a note needs at least 5 characters' });
  if (errors.length) {
    logAudit(ctx, actorId, { action: kind ?? 'event', recordType: FILING_RECORD, recordId: f.id, outcome: 'rejected', summary: `Rejected: ${errors.map((x) => x.message).join('; ')}. Nothing was recorded.`, details: { errors } });
    throw new ValidationError('Disclosure event not recorded', errors);
  }
  const at = ctx.now().toISOString();
  const next = { ...f };
  if (kind === 'started' && f.status !== 'in progress') next.status = 'in progress';
  if (kind === 'filed') { next.status = 'filed'; next.filedOn = filedOn; next.reference = String(reference).trim(); next.late = filedOn > f.dueDate; }
  const event = { id: nextId(ctx.store.read('disclosureEvents'), 'de-', 4), filingId: f.id, kind, at, by: { id: actorId, name: actor.display_name, role: actor.role }, filedOn: kind === 'filed' ? filedOn : null, reference: kind === 'filed' ? next.reference : null, note: String(note).trim() || null };
  const what = kind === 'filed' ? `filed on ${filedOn} (reference ${next.reference})${next.late ? `, ${daysBetween(f.dueDate, filedOn)} day(s) after the ${f.dueDate} due date` : ''}` : kind === 'started' ? 'work started' : `note: ${event.note}`;
  const b = auditBatch(ctx, actorId);
  b.add({ action: kind, recordType: FILING_RECORD, recordId: f.id, summary: `${f.filingType} ${f.id}: ${what}`, before: { status: f.status, filedOn: f.filedOn }, after: { status: next.status, filedOn: next.filedOn }, details: { eventId: event.id, by: event.by } });
  b.add({ action: 'create', recordType: 'Disclosure event', recordId: event.id, summary: `Disclosure event ${event.id} (${kind}) on filing ${f.id} by ${actor.display_name}`, details: { filingId: f.id } });
  ctx.store.write([{ collection: 'disclosures', record: next }, { collection: 'disclosureEvents', record: event }, ...b.ops]);
  return { filing: next, event };
}

/** A filing's history in time order, with any gap in it named. */
export function disclosureHistory(ctx, actorId, filingId) {
  authorize(ctx, actorId, 'disclosure.view', { action: 'view', recordType: FILING_RECORD, recordId: filingId ?? null });
  const f = filingId ? ctx.store.get('disclosures', filingId) : null;
  if (!f) throw new NotFoundError(`There is no disclosure filing ${filingId ?? '(none given)'}.`);
  const audit = ctx.store.read('audit');
  const events = ctx.store.read('disclosureEvents').filter((e) => e.filingId === f.id);
  const reminders = ctx.store.read('disclosureReminders').filter((r) => r.filingId === f.id);
  const entries = audit.filter((e) => e.recordType === FILING_RECORD && e.recordId === f.id);
  const gaps = [];
  if (f.status === 'filed' && !entries.some((e) => e.outcome === 'ok' && /filed/i.test(`${e.action} ${e.summary}`))) gaps.push(`filing ${f.id} is marked filed${f.filedOn ? ` on ${f.filedOn}` : ''} but its audit history has no record of the filing`);
  for (const ev of events) if (!entries.some((e) => e.details?.eventId === ev.id)) gaps.push(`event ${ev.id} (${ev.kind}) has no audit entry`);
  for (const r of reminders) if (!audit.some((e) => e.recordType === REMINDER_RECORD && e.recordId === r.id)) gaps.push(`reminder ${r.id} has no audit entry`);
  const timeline = [
    ...entries.map((e) => ({ at: e.at, what: e.summary, who: e.actorName, outcome: e.outcome, source: 'audit' })),
    ...reminders.flatMap((r) => audit.filter((e) => e.recordType === REMINDER_RECORD && e.recordId === r.id).map((e) => ({ at: e.at, what: e.summary, who: e.actorName, outcome: e.outcome, source: 'reminder' }))),
  ].sort((a, b) => a.at.localeCompare(b.at));
  return { filing: f, events, reminders, timeline, complete: !gaps.length, gaps };
}

/** Next reminder date for each open filing (for the screen). */
export function nextReminderOn(filing, asOf) {
  const s = reminderStage(filing, asOf);
  if (s || filing.filedOn) return s ? asOf : null;
  return addDays(filing.dueDate, -30);
}
