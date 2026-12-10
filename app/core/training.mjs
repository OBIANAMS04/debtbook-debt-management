// STORY-012 — Training and documentation tailored for TxDOT (REQ-020).
//
//   COURSES / GUIDE_SCREENS   The course catalogue (one course per demo role) and what each workspace screen is for.
//   scheduleSession           A trainer schedules a session of a course for named participants whose role it is for.
//   cancelSession             Cancels a session: every participant gets an in-app notice and the reason is kept.
//   conductSession            Records who attended; attendees then take the course's knowledge check.
//   submitKnowledgeCheck      A participant's answers are scored; passing (3 of 4) is the evidence the participant
//                             understands how to use the system, and writes their training record.
//   requestGuide              A guide tailored to the reader's role: the screens and actions that role really has,
//                             worked out from the same permission table the system enforces. A guide that names a
//                             screen or permission that does not exist is a documentation error and is not served.
//   renderGuideMarkdown       The same guide as Markdown; docs/training/guide-*.md are generated from it.
//
// Sessions, notices, knowledge checks, training records and guide requests are all audited with the user's details.
// The demo has no training-coordinator role: administrators act as trainers. Sessions, dates and attendees are sample
// data; the delivery plan in docs/training/README.md is proposed and is for TxDOT to agree.

import { ValidationError, NotFoundError, DebtBookError } from './errors.mjs';
import { authorize, auditBatch, logAudit, findActor, PERMISSIONS, PERMISSION_LABELS } from './context.mjs';
import { nextId } from './store.mjs';
import { isIsoDate, localDay } from './util.mjs';

export const TRAINING_RECORD = 'Training session';
export const GUIDE_RECORD = 'Documentation';
export const PASS_MARK = 3; // of 4 questions

/** Every workspace screen, what it is for, and the permission that lets a role use it (null = every signed-in role). */
export const GUIDE_SCREENS = [
  { id: 'debts', label: 'Debt Management Dashboard', permission: null, use: 'See every debt record and its payment schedule.', act: 'debt.write', viewSteps: ['Open Debt Management Dashboard.', 'Open a schedule to read its payment lines.'], steps: ['Open Debt Management Dashboard.', 'Fill in the debt record form; the system tells you exactly what to fix if a value is wrong.', 'Open a schedule to add, change or remove payment lines.'] },
  { id: 'records', label: 'Debt records management', permission: null, use: 'Update debt records with accuracy checks, see which records are inconsistent, and produce the audit preparation pack.', act: 'debt.write', viewSteps: ['Open Debt records management to see the accuracy check and the change register.', 'Produce the audit preparation pack for a period (auditors, analysts, debt managers and administrators).'], steps: ['Pick a record, change the fields and save; a stale edit or an inconsistent value is refused with the reason.', 'Produce the audit preparation pack for a period: accuracy, change register, unlogged changes, payments and attempts in one step.'] },
  { id: 'accounting', label: 'Accounting dashboard', permission: 'accounting.report', use: 'Automated debt accounting schedules by fiscal year and the GASB long-term debt note support, with each element checked.', act: 'accounting.run', viewSteps: ['Open the Accounting dashboard.', 'Generate the GASB report from the latest schedule run and read which elements pass.'], steps: ['Generate the accounting schedules for an as-of date; debts with missing or inconsistent data are listed, not guessed.', 'Generate the GASB report and read which elements pass; a failed element says why.'] },
  { id: 'disclosures', label: 'Disclosure tracking', permission: 'disclosure.view', use: 'Every continuing-disclosure filing with its due date, reminders and full audit history.', act: 'disclosure.manage', viewSteps: ['Open a filing to read its audit history; any gap in it is named.'], steps: ['Run the reminder job (it also runs as a scheduled job); reminders that cannot be delivered are listed and retried.', 'Open a filing and record work started, the filing (date and reference) or a note.'] },
  { id: 'platform', label: 'Debt management platform', permission: 'register.verify', use: 'The system of record: every obligation, its version history (SHA-256 hash chain) and a verification that the book is consistent.', act: 'register.manage', viewSteps: ['Verify the system of record and read any inconsistency it names.'], steps: ['Enter a new obligation; it is recorded, read back and confirmed against its hash.', 'Revise an obligation on its current version; the new version joins its chain.', 'Verify the system of record; anything changed outside the platform is named.'] },
  { id: 'analytics', label: 'AI Analytics Dashboard', permission: 'analysis.run', use: 'Run the rules-based risk rating (a transparent stand-in for an AI model) and review each rating.', steps: ['Pick the as-of date and run the analysis.', 'A risk reviewer accepts or overrides each rating; until then it is advisory.'] },
  { id: 'reports', label: 'Reporting Dashboard', permission: 'report.generate', use: 'Generate portfolio reports for a date.', steps: ['Choose the scope and the as-of date.', 'Generate the report; missing data is shown as "No data available", never as zero.'] },
  { id: 'advanced', label: 'Advanced Reporting Dashboard', permission: 'analytics.advanced', use: 'Composition, concentration, maturity ladder, cost, coverage and trend analytics.', steps: ['Choose the scope and the as-of date.', 'Apply analytics; data gaps are listed by debt.'] },
  { id: 'integration', label: 'TxDOT integration job', permission: 'integration.run', use: 'Send debt records to the TxDOT ledger (a simulated endpoint in the demo), encrypted.', steps: ['Run the integration; each attempt has a timeout and a capped number of retries.', 'Read the attempt log for what was sent and what failed.'] },
  { id: 'bonds', label: 'Bond management dashboard', permission: 'bond.write', use: 'Enter a bond issuance and its debt-service schedule; run the due-payment job.', steps: ['Enter the series, par, coupon, dates and payment frequency.', 'Run the due-payment job to produce report entries and disclosure reminders.'] },
  { id: 'lifecycle', label: 'Debt Lifecycle Dashboard', permission: 'lifecycle.view', use: 'Follow each debt from planned issuance to close.', act: 'lifecycle.manage', viewSteps: ['Open a debt on the lifecycle board to read its stage, position and timeline.'], steps: ['Open a debt on the lifecycle board.', 'Record its issuance, schedule a repayment, or move it to the next stage.'] },
  { id: 'forecasting', label: 'Forecasting Dashboard', permission: 'forecast.run', use: 'Debt-service forecasts and portfolio analyses (deterministic stand-in for an AI model), held for a second person to review.', steps: ['Run forecasting for an as-of date and horizon.', 'A second person reviews each forecast before it is relied on.'] },
  { id: 'scoring', label: 'Scoring Dashboard', permission: 'scoring.evaluate', use: 'Score submissions against the published criteria; resolve ties with a written rationale.', steps: ['Enter a submission and evaluate it.', 'Resolve a tie by naming who ranks first and why.'] },
  { id: 'security', label: 'Security events', permission: 'security.manage', use: 'Watch refused requests, breach alerts and encrypted transmissions; clear lockouts.', steps: ['Read the security event log.', 'Clear a lockout once the cause is understood.'] },
  { id: 'compliance', label: 'Compliance Dashboard', permission: 'audit.conduct', use: 'Conduct a compliance audit for a period and verify a report has not been altered.', steps: ['Pick the period and conduct the audit.', 'Verify the report digest before relying on it.'] },
  { id: 'support', label: 'Support and maintenance', permission: null, use: 'Ask for support and follow your request against its response target; see which updates and patches are applied. Response targets are proposed terms, not commitments.', act: 'support.request', viewSteps: ['Open Support and maintenance to see open requests, their response targets and the applied updates.', 'Respond to or resolve a request where your role allows (vendor support staff and administrators).'], steps: ['Open Support and maintenance.', 'Describe the issue and pick its priority; the response-due time is shown at once.', 'Follow the request: the first response, whether it met the target, and the resolution are recorded.'] },
  { id: 'docs', label: 'Documentation portal', permission: 'docs.read', use: 'Every document with its version, its version history and whether it is complete and up to date; report a section that is out of date.', steps: ['Open Documentation portal; the status at the top says whether the documentation is complete and up to date, and why not.', 'Open a document to read it with its version history.', 'Report a section as outdated; document owners and administrators save a new version that resolves the report.'] },
  { id: 'training', label: 'Training Portal', permission: null, use: 'Your training sessions, knowledge checks and your role guide.', steps: ['Open your role guide.', 'Take the knowledge check for a session you attended.'] },
  { id: 'audit', label: 'Audit log', permission: null, use: 'Who did what, when, with before and after values; refusals and rejections too.', steps: ['Filter by record type or outcome.'] },
];

const q = (id, text, options, answer) => ({ id, text, options, answer });
const COMMON = [
  q('c1', 'You try something your role does not allow. What happens?', ['It is done anyway and flagged later', 'It is refused, nothing changes, and the refusal is written to the audit log', 'The screen goes blank with no message'], 1),
  q('c2', 'Where do you see who changed a record, when, and the values before and after?', ['The Audit log', 'Nowhere; changes are not recorded', 'Only in an emailed report'], 0),
];

/** One course per demo role. Titles follow the sample training records in demo/demo-spec.json where there is one. */
export const COURSES = [
  { id: 'crs-debt', title: 'Debt case files and risk reviews', audience: ['debt manager'], minutes: 90, screens: ['debts', 'lifecycle', 'bonds', 'analytics'],
    questions: [...COMMON, q('d1', 'A repayment would schedule more principal than is still unscheduled. What does the system do?', ['Saves it and lowers the balance', 'Rejects it with the reason and changes nothing', 'Saves it silently'], 1), q('d2', 'When does an AI risk rating count?', ['As soon as it is produced', 'After a risk reviewer accepts or overrides it', 'Never'], 1)] },
  { id: 'crs-analyst', title: 'Reporting, analytics and forecasting', audience: ['finance analyst'], minutes: 90, screens: ['reports', 'advanced', 'forecasting', 'scoring'],
    questions: [...COMMON, q('a1', 'A debt has no interest rate. What does a forecast do with it?', ['Assumes 0%', 'Flags the data gap and leaves the debt out of the totals', 'Uses last year\'s average rate'], 1), q('a2', 'Who reviews a forecast before it is relied on?', ['A second person, not the one who ran it', 'Nobody', 'The person who ran it'], 0)] },
  { id: 'crs-disclosure', title: 'Continuing disclosure tracking', audience: ['disclosure officer'], minutes: 60, screens: ['bonds', 'reports'],
    questions: [...COMMON, q('s1', 'A scheduled bond payment falls due. What does the due-payment job produce?', ['Nothing until someone asks', 'A financial report entry and a continuing-disclosure reminder', 'An automatic filing to EMMA'], 1), q('s2', 'A reminder has nobody to go to. How is it recorded?', ['As sent', 'As not sent, and audited as a failure', 'It is deleted'], 1)] },
  { id: 'crs-risk', title: 'Reviewing AI risk ratings', audience: ['risk reviewer'], minutes: 60, screens: ['analytics', 'forecasting'],
    questions: [...COMMON, q('r1', 'What produces the risk rating in this release?', ['An external AI service', 'Published, deterministic rules standing in for an AI model', 'A random score'], 1), q('r2', 'You disagree with a rating. What do you do?', ['Override it with your reason; both are kept', 'Delete it', 'Ignore it'], 0)] },
  { id: 'crs-audit', title: 'Audit preparation pack', audience: ['auditor'], minutes: 60, screens: ['compliance', 'audit', 'lifecycle'],
    questions: [...COMMON, q('u1', 'How do you know a compliance report was not altered after it was produced?', ['Verify its SHA-256 digest', 'Check the file date', 'You cannot'], 0), q('u2', 'A record was changed but has no audit entry. What does the compliance audit report?', ['Nothing', 'A data-missing finding naming the record', 'A pass'], 1)] },
  { id: 'crs-admin', title: 'Administration, security and integration', audience: ['administrator'], minutes: 90, screens: ['security', 'integration', 'compliance', 'training'],
    questions: [...COMMON, q('m1', 'An account is refused three times in 15 minutes. What happens?', ['Nothing', 'A breach alert is raised and the account is locked until an administrator clears it', 'The account is deleted'], 1), q('m2', 'How are records sent to the TxDOT ledger in the demo?', ['As plain JSON', 'Encrypted with AES-GCM-256; plaintext is refused', 'By email'], 1)] },
  { id: 'crs-vendor', title: 'Security and data handling for vendor staff', audience: ['vendor staff'], minutes: 45, screens: ['training', 'audit'],
    questions: [...COMMON, q('v1', 'Vendor staff try to change a debt record. What happens?', ['It is saved', 'It is refused, nothing changes, and the refusal is logged with their name', 'It is saved as a draft'], 1), q('v2', 'Is the data in the demo real?', ['Yes', 'No: every person, debt and amount is invented sample data', 'Partly'], 1)] },
];

const holds = (role, permission) => permission == null || (PERMISSIONS[permission] ?? []).includes(role);
/** Plain-English names for every permission, as the guides say them. */
export const GUIDE_LABELS = {
  'debt.write': 'create and change debt records and payment schedules',
  'analysis.run': 'run the risk analysis',
  'report.generate': 'generate reports',
  'integration.run': 'run the TxDOT integration',
  'bond.write': 'enter bond issuances',
  'bond.process-due': 'run the due-payment job',
  'payment.record': 'record payments',
};
const label = (p) => GUIDE_LABELS[p] ?? PERMISSION_LABELS[p] ?? p;
const person = (ctx, id) => ctx.store.get('people', id);
const who = (a, id) => ({ id, name: a?.display_name ?? id, role: a?.role ?? null });

/** Checks a guide's source for documentation errors: every screen and permission it names must exist. */
export function validateGuideSource({ screens = GUIDE_SCREENS, courses = COURSES } = {}) {
  const errors = [];
  const ids = new Set(screens.map((s) => s.id));
  for (const s of screens) {
    for (const p of [s.permission, s.act].filter(Boolean)) if (!PERMISSIONS[p] || !label(p)) errors.push(`screen ${s.id} names permission "${p}", which does not exist`);
    if (!s.steps?.length || s.steps.some((x) => !x || !x.trim())) errors.push(`screen ${s.id} has an empty step`);
  }
  for (const c of courses) {
    for (const id of c.screens) if (!ids.has(id)) errors.push(`course "${c.title}" names screen "${id}", which does not exist`);
    for (const qq of c.questions) if (!(qq.answer >= 0 && qq.answer < qq.options.length)) errors.push(`course "${c.title}" question ${qq.id} has no valid answer`);
  }
  return errors;
}

/** The guide for a role, built from the live permission table (pure). */
export function buildGuide(role, { screens = GUIDE_SCREENS, courses = COURSES } = {}) {
  const errors = validateGuideSource({ screens, courses });
  if (errors.length) throw new DebtBookError('documentation-error', `The ${role} guide has documentation errors and was not served: ${errors.join('; ')}.`);
  const mine = screens.filter((s) => holds(role, s.permission));
  const can = Object.keys(PERMISSIONS).filter((p) => PERMISSIONS[p].includes(role)).map(label);
  const cannot = Object.keys(PERMISSIONS).filter((p) => !PERMISSIONS[p].includes(role)).map(label);
  const course = courses.find((c) => c.audience.includes(role)) ?? null;
  return {
    role,
    title: `DebtBook guide for the ${role} role`,
    course: course ? { id: course.id, title: course.title, minutes: course.minutes } : null,
    can,
    cannot,
    screens: mine.map((s) => { const readOnly = Boolean(s.act && !holds(role, s.act)); return { id: s.id, label: s.label, use: s.use, steps: readOnly ? s.viewSteps ?? s.steps : s.steps, readOnly }; }),
    note: 'Working in the demo on sample data. This guide is generated from the same permission table the system enforces, so it lists exactly what this role can do.',
  };
}

export function renderGuideMarkdown(g) {
  const lines = [`# ${g.title}`, '', `_${g.note}_`, ''];
  if (g.course) lines.push(`Course: **${g.course.title}** (${g.course.minutes} minutes, with a 4-question knowledge check; pass mark ${PASS_MARK} of 4).`, '');
  lines.push('## What this role can do', '', ...(g.can.length ? g.can.map((c) => `- ${c}`) : ['- read the screens below']), '');
  lines.push('## Your screens', '');
  for (const s of g.screens) lines.push(`### ${s.label}${s.readOnly ? ' (view only)' : ''}`, '', s.use, '', ...s.steps.map((x, i) => `${i + 1}. ${x}`), '');
  lines.push('## What this role cannot do', '', 'The system refuses these and writes the refusal to the audit log:', '', ...g.cannot.map((c) => `- ${c}`), '');
  return lines.join('\n');
}

/** A reader asks for a guide. Their own role's guide, or any role's for an administrator (the trainer). Audited. */
export function requestGuide(ctx, actorId, { role = null, source = undefined } = {}) {
  const actor = findActor(ctx, actorId);
  const forRole = role ?? actor?.role ?? null;
  const permission = forRole && actor && forRole !== actor.role ? 'training.conduct' : 'docs.read';
  authorize(ctx, actorId, permission, { action: 'read', recordType: GUIDE_RECORD, recordId: forRole ? `guide:${forRole}` : null });
  const known = new Set(Object.values(PERMISSIONS).flat());
  if (!known.has(forRole)) {
    logAudit(ctx, actorId, { action: 'read', recordType: GUIDE_RECORD, recordId: `guide:${forRole}`, outcome: 'rejected', summary: `Rejected: there is no ${forRole} role, so there is no guide for it.` });
    throw new NotFoundError(`There is no ${forRole} role, so there is no guide for it.`);
  }
  let guide;
  try {
    guide = buildGuide(forRole, source);
  } catch (err) {
    logAudit(ctx, actorId, { action: 'read', recordType: GUIDE_RECORD, recordId: `guide:${forRole}`, outcome: 'failed', summary: err.message });
    throw err;
  }
  const b = auditBatch(ctx, actorId);
  b.add({ action: 'read', recordType: GUIDE_RECORD, recordId: `guide:${forRole}`, summary: `${actor.display_name} (${actor.role}) opened the ${forRole} guide: ${guide.screens.length} screens`, details: { reader: who(actor, actorId), guideRole: forRole } });
  ctx.store.write(b.ops);
  return guide;
}

function loadSession(ctx, actorId, id, action) {
  const s = id ? ctx.store.get('trainingSessions', id) : null;
  if (!s) {
    logAudit(ctx, actorId, { action, recordType: TRAINING_RECORD, recordId: id ?? null, outcome: 'rejected', summary: `Rejected: there is no training session ${id ?? '(none given)'}.` });
    throw new NotFoundError(`There is no training session ${id ?? '(none given)'}.`);
  }
  return s;
}
function reject(ctx, actorId, action, recordId, what, errors) {
  logAudit(ctx, actorId, { action, recordType: TRAINING_RECORD, recordId, outcome: 'rejected', summary: `Rejected: ${errors.map((x) => x.message).join('; ')}. Nothing was changed.`, details: { errors } });
  throw new ValidationError(what, errors);
}

export function scheduleSession(ctx, actorId, { courseId, date, participants = [] } = {}) {
  const actor = authorize(ctx, actorId, 'training.conduct', { action: 'schedule', recordType: TRAINING_RECORD });
  const course = COURSES.find((c) => c.id === courseId);
  const errors = [];
  if (!course) errors.push({ field: 'courseId', message: 'choose a course from the catalogue' });
  if (!isIsoDate(date)) errors.push({ field: 'date', message: 'session date must be a real date (YYYY-MM-DD)' });
  else if (date < localDay(ctx.now())) errors.push({ field: 'date', message: `session date ${date} has passed` });
  const ids = [...new Set(participants.filter(Boolean))];
  if (!ids.length) errors.push({ field: 'participants', message: 'add at least one participant' });
  for (const id of ids) {
    const p = person(ctx, id);
    if (!p) errors.push({ field: 'participants', message: `${id} is not a known person` });
    else if (!p.active) errors.push({ field: 'participants', message: `${p.display_name}'s account is deactivated` });
    else if (course && !course.audience.includes(p.role)) errors.push({ field: 'participants', message: `${p.display_name} is a ${p.role}; "${course.title}" is tailored for the ${course.audience.join(', ')} role` });
  }
  if (errors.length) reject(ctx, actorId, 'schedule', null, 'Session not scheduled', errors);
  const at = ctx.now().toISOString();
  const session = { id: nextId(ctx.store.read('trainingSessions'), 'ts-', 4), courseId, courseTitle: course.title, date, participants: ids, status: 'scheduled', trainer: who(actor, actorId), createdAt: at, attended: [], cancelReason: null, sample: true };
  const b = auditBatch(ctx, actorId);
  b.add({ action: 'schedule', recordType: TRAINING_RECORD, recordId: session.id, summary: `Scheduled "${course.title}" for ${date} with ${ids.map((i) => person(ctx, i).display_name).join(', ')}`, after: { status: 'scheduled', date, participants: ids }, details: { trainer: who(actor, actorId), participants: ids.map((i) => who(person(ctx, i), i)) } });
  ctx.store.write([{ collection: 'trainingSessions', record: session }, ...b.ops]);
  return session;
}

/** Cancels a scheduled session. Each participant gets an in-app notice; nothing about their training record changes. */
export function cancelSession(ctx, actorId, { sessionId, reason } = {}) {
  const actor = authorize(ctx, actorId, 'training.conduct', { action: 'cancel', recordType: TRAINING_RECORD, recordId: sessionId ?? null });
  const s = loadSession(ctx, actorId, sessionId, 'cancel');
  const errors = [];
  if (s.status !== 'scheduled') errors.push({ field: 'sessionId', message: `session ${s.id} is ${s.status}; only a scheduled session can be cancelled` });
  if (!reason || String(reason).trim().length < 5) errors.push({ field: 'reason', message: 'give a reason of at least 5 characters; participants see it' });
  if (errors.length) reject(ctx, actorId, 'cancel', s.id, 'Session not cancelled', errors);
  const at = ctx.now().toISOString();
  const next = { ...s, status: 'cancelled', cancelReason: String(reason).trim(), cancelledAt: at };
  const notices = ctx.store.read('trainingNotices');
  const ops = [];
  const b = auditBatch(ctx, actorId);
  for (const pid of s.participants) {
    const notice = { id: nextId(notices, 'tn-', 4), sessionId: s.id, to: pid, toName: person(ctx, pid)?.display_name ?? pid, at, message: `"${s.courseTitle}" on ${s.date} is cancelled: ${next.cancelReason}. You will be offered another session.`, channel: 'in-app (demo)' };
    notices.push(notice);
    ops.push({ collection: 'trainingNotices', record: notice });
    b.add({ action: 'notify', recordType: 'Training notice', recordId: notice.id, summary: `Cancellation notice to ${notice.toName} for session ${s.id}`, details: { to: who(person(ctx, pid), pid) } });
  }
  b.add({ action: 'cancel', recordType: TRAINING_RECORD, recordId: s.id, summary: `Cancelled "${s.courseTitle}" on ${s.date}: ${next.cancelReason}. ${s.participants.length} participant(s) notified.`, before: { status: s.status }, after: { status: 'cancelled' }, details: { trainer: who(actor, actorId) } });
  ctx.store.write([{ collection: 'trainingSessions', record: next }, ...ops, ...b.ops]);
  return { session: next, notified: s.participants.length };
}

/** Records attendance. Attendees can then take the knowledge check; absentees are listed for a follow-up session. */
export function conductSession(ctx, actorId, { sessionId, attended = [] } = {}) {
  const actor = authorize(ctx, actorId, 'training.conduct', { action: 'conduct', recordType: TRAINING_RECORD, recordId: sessionId ?? null });
  const s = loadSession(ctx, actorId, sessionId, 'conduct');
  const errors = [];
  if (s.status === 'cancelled') errors.push({ field: 'sessionId', message: `session ${s.id} was cancelled (${s.cancelReason}); schedule a new one` });
  else if (s.status !== 'scheduled') errors.push({ field: 'sessionId', message: `session ${s.id} was already conducted` });
  const present = [...new Set(attended)];
  for (const id of present) if (!s.participants.includes(id)) errors.push({ field: 'attended', message: `${id} is not a participant of session ${s.id}` });
  if (!present.length) errors.push({ field: 'attended', message: 'record at least one attendee, or cancel the session' });
  if (errors.length) reject(ctx, actorId, 'conduct', s.id, 'Session not recorded', errors);
  const next = { ...s, status: 'conducted', attended: present, conductedAt: ctx.now().toISOString() };
  const absent = s.participants.filter((p) => !present.includes(p));
  const b = auditBatch(ctx, actorId);
  b.add({ action: 'conduct', recordType: TRAINING_RECORD, recordId: s.id, summary: `Conducted "${s.courseTitle}": ${present.length} attended${absent.length ? `, ${absent.length} absent (follow-up needed)` : ''}`, before: { status: s.status }, after: { status: 'conducted', attended: present }, details: { trainer: who(actor, actorId), attended: present.map((i) => who(person(ctx, i), i)), absent: absent.map((i) => who(person(ctx, i), i)) } });
  ctx.store.write([{ collection: 'trainingSessions', record: next }, ...b.ops]);
  return { session: next, absent };
}

/**
 * A participant submits their knowledge check (answers: { questionId: optionIndex }). Passing writes their training
 * record; failing flags a follow-up. One check per participant per session (a second submission is refused).
 */
export function submitKnowledgeCheck(ctx, actorId, { sessionId, answers = {} } = {}) {
  const actor = authorize(ctx, actorId, 'docs.read', { action: 'check', recordType: TRAINING_RECORD, recordId: sessionId ?? null });
  const s = loadSession(ctx, actorId, sessionId, 'check');
  const course = COURSES.find((c) => c.id === s.courseId);
  const errors = [];
  if (s.status !== 'conducted') errors.push({ field: 'sessionId', message: `session ${s.id} is ${s.status}; the knowledge check opens after the session is conducted` });
  else if (!s.attended.includes(actorId)) errors.push({ field: 'sessionId', message: `${actor.display_name} did not attend session ${s.id}` });
  if (ctx.store.read('knowledgeChecks').some((k) => k.sessionId === s.id && k.personId === actorId)) errors.push({ field: 'sessionId', message: `${actor.display_name} already took the knowledge check for session ${s.id}` });
  const missing = course.questions.filter((qq) => answers[qq.id] == null || answers[qq.id] === '');
  if (missing.length) errors.push({ field: 'answers', message: `answer every question (${missing.length} left)` });
  if (errors.length) reject(ctx, actorId, 'check', s.id, 'Knowledge check not recorded', errors);
  const marked = course.questions.map((qq) => ({ id: qq.id, correct: Number(answers[qq.id]) === qq.answer }));
  const score = marked.filter((m) => m.correct).length;
  const passed = score >= PASS_MARK;
  const at = ctx.now().toISOString();
  const check = { id: nextId(ctx.store.read('knowledgeChecks'), 'kc-', 4), sessionId: s.id, courseId: course.id, personId: actorId, person: who(actor, actorId), score, of: course.questions.length, passed, outcome: passed ? 'understands system usage' : 'follow-up needed', marked, at };
  const ops = [{ collection: 'knowledgeChecks', record: check }];
  const b = auditBatch(ctx, actorId);
  b.add({ action: 'check', recordType: 'Knowledge check', recordId: check.id, summary: `${actor.display_name} (${actor.role}) scored ${score}/${check.of} on "${course.title}": ${check.outcome}`, details: { person: check.person, sessionId: s.id } });
  if (passed) {
    const rec = { id: nextId(ctx.store.read('trainingRecords'), 'tr-', 4), personId: actorId, course: course.title, completedOn: localDay(ctx.now()), sessionId: s.id, checkId: check.id };
    ops.push({ collection: 'trainingRecords', record: rec });
    b.add({ action: 'create', recordType: 'Training record', recordId: rec.id, summary: `Training completed: ${actor.display_name}, "${course.title}"`, details: { person: check.person } });
  }
  ctx.store.write([...ops, ...b.ops]);
  return check;
}

/** A session with its outcome per participant (pure read for the portal). */
export function sessionOutcome(ctx, session) {
  const checks = ctx.store.read('knowledgeChecks').filter((k) => k.sessionId === session.id);
  return session.participants.map((pid) => {
    const p = person(ctx, pid);
    const k = checks.find((c) => c.personId === pid);
    const outcome = session.status === 'cancelled' ? 'session cancelled'
      : session.status === 'scheduled' ? 'not yet held'
        : !session.attended.includes(pid) ? 'absent: follow-up needed'
          : !k ? 'knowledge check pending'
            : k.outcome;
    return { personId: pid, name: p?.display_name ?? pid, role: p?.role ?? null, score: k ? `${k.score}/${k.of}` : null, outcome };
  });
}

/** The questions for a course, without the answers (what a participant sees). */
export const courseQuestions = (courseId) => (COURSES.find((c) => c.id === courseId)?.questions ?? []).map(({ id, text, options }) => ({ id, text, options }));
