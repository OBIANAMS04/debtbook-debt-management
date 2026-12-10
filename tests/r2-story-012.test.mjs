// STORY-012 — Training and documentation tailored for TxDOT: sessions, knowledge checks, role guides, audit.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import {
  scheduleSession, cancelSession, conductSession, submitKnowledgeCheck, sessionOutcome, requestGuide, buildGuide,
  renderGuideMarkdown, validateGuideSource, GUIDE_SCREENS, COURSES, courseQuestions, PASS_MARK,
  AccessDeniedError, ValidationError, DebtBookError, generateComplianceReport,
} from '../app/core/index.mjs';
import { makeSystem, newAudit, PEOPLE } from './r0-fixture.mjs';

const course = (id) => COURSES.find((c) => c.id === id);
const correct = (id) => Object.fromEntries(course(id).questions.map((q) => [q.id, q.answer]));
const wrongAll = (id) => Object.fromEntries(course(id).questions.map((q) => [q.id, (q.answer + 1) % q.options.length]));

test('STORY-012 AC1: Given a training session, when it is conducted, then participants understand system usage.', () => {
  const { ctx, store, tick } = makeSystem();
  const s = scheduleSession(ctx, PEOPLE.admin, { courseId: 'crs-debt', date: '2026-12-15', participants: ['p101', 'p102'] });
  assert.equal(s.status, 'scheduled');
  tick();
  conductSession(ctx, PEOPLE.admin, { sessionId: s.id, attended: ['p101', 'p102'] });
  // The participant sees the questions without the answers.
  assert.ok(courseQuestions('crs-debt').every((q) => !('answer' in q)));
  const elena = submitKnowledgeCheck(ctx, 'p101', { sessionId: s.id, answers: correct('crs-debt') });
  assert.deepEqual([elena.score, elena.of, elena.passed, elena.outcome], [4, 4, true, 'understands system usage']);
  // 3 of 4 is the pass mark.
  const three = { ...correct('crs-debt'), d2: 0 };
  const noor = submitKnowledgeCheck(ctx, 'p102', { sessionId: s.id, answers: three });
  assert.equal(PASS_MARK, 3);
  assert.deepEqual([noor.score, noor.passed], [3, true]);
  assert.deepEqual(sessionOutcome(ctx, store.get('trainingSessions', s.id)).map((o) => [o.name, o.score, o.outcome]), [['Elena Ruiz', '4/4', 'understands system usage'], ['Noor Tanaka', '3/4', 'understands system usage']]);
  // Passing writes the training record.
  const recs = store.read('trainingRecords').filter((r) => r.sessionId === s.id);
  assert.deepEqual(recs.map((r) => [r.personId, r.course, r.completedOn]), [['p101', 'Debt case files and risk reviews', '2026-12-10'], ['p102', 'Debt case files and risk reviews', '2026-12-10']]);
  // Every course is tailored to a role and checks understanding of that role's screens.
  for (const c of COURSES) {
    assert.equal(c.questions.length, 4);
    assert.ok(c.audience.length === 1 && c.screens.length >= 2);
  }
});

test('STORY-012 AC1 failure paths: cancellation notifies participants, a cancelled session cannot run, absentees and fails need follow-up, wrong audience refused', () => {
  const { ctx, store } = makeSystem();
  const s = scheduleSession(ctx, PEOPLE.admin, { courseId: 'crs-analyst', date: '2026-12-16', participants: ['p103'] });
  assert.throws(() => cancelSession(ctx, PEOPLE.admin, { sessionId: s.id, reason: '' }), /reason of at least 5 characters/);
  const c = cancelSession(ctx, PEOPLE.admin, { sessionId: s.id, reason: 'trainer unavailable; new date to follow' });
  assert.equal(c.notified, 1);
  const notice = store.read('trainingNotices')[0];
  assert.equal(notice.to, 'p103');
  assert.match(notice.message, /"Reporting, analytics and forecasting" on 2026-12-16 is cancelled: trainer unavailable; new date to follow/);
  assert.throws(() => conductSession(ctx, PEOPLE.admin, { sessionId: s.id, attended: ['p103'] }), /was cancelled \(trainer unavailable; new date to follow\); schedule a new one/);
  assert.equal(sessionOutcome(ctx, store.get('trainingSessions', s.id))[0].outcome, 'session cancelled');
  assert.throws(() => submitKnowledgeCheck(ctx, 'p103', { sessionId: s.id, answers: correct('crs-analyst') }), /is cancelled; the knowledge check opens after the session is conducted/);

  const t = scheduleSession(ctx, PEOPLE.admin, { courseId: 'crs-debt', date: '2026-12-17', participants: ['p101', 'p102'] });
  conductSession(ctx, PEOPLE.admin, { sessionId: t.id, attended: ['p101'] });
  const fail = submitKnowledgeCheck(ctx, 'p101', { sessionId: t.id, answers: wrongAll('crs-debt') });
  assert.deepEqual([fail.score, fail.passed, fail.outcome], [0, false, 'follow-up needed']);
  assert.equal(store.read('trainingRecords').filter((r) => r.sessionId === t.id).length, 0, 'no training record without a pass');
  assert.deepEqual(sessionOutcome(ctx, store.get('trainingSessions', t.id)).map((o) => o.outcome), ['follow-up needed', 'absent: follow-up needed']);
  assert.throws(() => submitKnowledgeCheck(ctx, 'p102', { sessionId: t.id, answers: correct('crs-debt') }), /did not attend/);
  assert.throws(() => submitKnowledgeCheck(ctx, 'p101', { sessionId: t.id, answers: correct('crs-debt') }), /already took the knowledge check/);
  assert.throws(() => submitKnowledgeCheck(ctx, 'p101', { sessionId: t.id, answers: {} }), /answer every question \(4 left\)/);
  // Tailoring: the wrong audience, a deactivated account, a past date.
  assert.throws(() => scheduleSession(ctx, PEOPLE.admin, { courseId: 'crs-debt', date: '2026-12-01', participants: ['p103', 'p109'] }), (e) => {
    const m = e.errors.map((x) => x.message).join(' | ');
    return e instanceof ValidationError && /has passed/.test(m) && /Marcus Bell is a finance analyst; "Debt case files and risk reviews" is tailored for the debt manager role/.test(m) && /Dara Flores's account is deactivated/.test(m);
  });
  assert.throws(() => scheduleSession(ctx, PEOPLE.debtManager, { courseId: 'crs-debt', date: '2026-12-20', participants: ['p101'] }), AccessDeniedError);
});

test('STORY-012 AC2: Given a documentation request, when it is made, then the system provides tailored guides.', () => {
  const { ctx } = makeSystem();
  const analyst = requestGuide(ctx, PEOPLE.analyst);
  assert.equal(analyst.role, 'finance analyst');
  assert.equal(analyst.course.title, 'Reporting, analytics and forecasting');
  const ids = analyst.screens.map((s) => s.id);
  assert.ok(ids.includes('forecasting') && ids.includes('reports') && !ids.includes('security') && !ids.includes('compliance'));
  assert.ok(analyst.screens.find((s) => s.id === 'lifecycle').readOnly, 'an analyst views lifecycles but cannot change them');
  assert.ok(analyst.cannot.includes('manage debt lifecycles') && analyst.can.includes('run forecasting'));
  const vendor = requestGuide(ctx, PEOPLE.vendor);
  assert.deepEqual(vendor.can, ['respond to support requests', 'run the support response check', 'read documentation']);
  assert.ok(vendor.cannot.includes('create and change debt records and payment schedules'));
  // Tailored means different: no two roles get the same guide.
  const admin = requestGuide(ctx, PEOPLE.admin);
  assert.notDeepEqual(admin.screens.map((s) => s.id), analyst.screens.map((s) => s.id));
  assert.ok(admin.screens.some((s) => s.id === 'security'));
  // The trainer can open any role's guide; it is the same one that role gets.
  assert.deepEqual(requestGuide(ctx, PEOPLE.admin, { role: 'auditor' }), requestGuide(ctx, PEOPLE.auditor));
  // The guides in docs/training are generated from the same source and are up to date.
  for (const role of ['debt manager', 'finance analyst', 'disclosure officer', 'risk reviewer', 'auditor', 'administrator', 'vendor staff']) {
    const file = new URL(`../docs/training/guide-${role.replace(/\s+/g, '-')}.md`, import.meta.url);
    assert.ok(fs.readFileSync(file, 'utf8').startsWith(renderGuideMarkdown(buildGuide(role))), `docs/training guide for ${role} is current`);
  }
  assert.match(execFileSync(process.execPath, ['scripts/build-training-docs.mjs', '--check'], { cwd: new URL('..', import.meta.url) }).toString(), /up to date/);
  // Every screen the app shows is documented, and every documented screen exists in the app.
  const app = fs.readFileSync(new URL('../app/app.js', import.meta.url), 'utf8');
  const appScreens = [...app.matchAll(/\{ id: '([a-z]+)', label: '[^']+', story:/g)].map((m) => m[1]);
  assert.deepEqual(new Set(GUIDE_SCREENS.map((s) => s.id)), new Set(appScreens));
});

test('STORY-012 AC2 failure paths: documentation errors are not served, unauthorized documentation access is refused', () => {
  const { ctx, store } = makeSystem();
  // A guide source naming a screen or permission that does not exist is a documentation error.
  const broken = { screens: [...GUIDE_SCREENS, { id: 'ghost', label: 'Ghost', permission: 'ghost.view', use: 'x', steps: [''] }], courses: [{ ...COURSES[0], screens: ['debts', 'nowhere'] }] };
  const errs = validateGuideSource(broken);
  assert.ok(errs.includes('screen ghost names permission "ghost.view", which does not exist'));
  assert.ok(errs.includes('screen ghost has an empty step'));
  assert.ok(errs.includes('course "Debt case files and risk reviews" names screen "nowhere", which does not exist'));
  assert.deepEqual(validateGuideSource(), []);
  assert.throws(() => requestGuide(ctx, PEOPLE.analyst, { source: broken }), (e) => e instanceof DebtBookError && e.code === 'documentation-error' && /was not served/.test(e.message));
  assert.equal(newAudit(store).at(-1).outcome, 'failed');
  assert.throws(() => requestGuide(ctx, PEOPLE.admin, { role: 'treasurer' }), /There is no treasurer role/);
  // Unauthorized access: vendor staff may not read another role's guide; deactivated and system accounts are refused.
  assert.throws(() => requestGuide(ctx, PEOPLE.vendor, { role: 'administrator' }), (e) => e instanceof AccessDeniedError && /may not conduct training or read another role's guide/.test(e.message));
  assert.throws(() => requestGuide(ctx, PEOPLE.deactivated), /deactivated/);
  assert.throws(() => requestGuide(ctx, 'sys-scheduler'), /may not read documentation/);
  assert.equal(newAudit(store).filter((e) => e.outcome === 'refused' && e.recordType === 'Documentation').length, 3);
});

test('STORY-012 Trust: Training sessions and documentation access are logged with user details.', async () => {
  const { ctx, store, tick } = makeSystem();
  const s = scheduleSession(ctx, PEOPLE.admin, { courseId: 'crs-disclosure', date: '2026-12-18', participants: ['p104'] });
  tick();
  conductSession(ctx, PEOPLE.admin, { sessionId: s.id, attended: ['p104'] });
  tick();
  submitKnowledgeCheck(ctx, PEOPLE.disclosure, { sessionId: s.id, answers: correct('crs-disclosure') });
  const t = scheduleSession(ctx, PEOPLE.admin, { courseId: 'crs-audit', date: '2026-12-19', participants: ['p106'] });
  cancelSession(ctx, PEOPLE.admin, { sessionId: t.id, reason: 'room not available' });
  tick();
  requestGuide(ctx, PEOPLE.disclosure);
  const a = newAudit(store);
  const sess = a.filter((e) => e.recordType === 'Training session');
  assert.deepEqual(sess.map((e) => e.action), ['schedule', 'conduct', 'schedule', 'cancel']);
  for (const e of sess) {
    assert.deepEqual([e.actorId, e.actorName, e.actorRole], ['p107', 'Wei Chen', 'administrator']);
    assert.ok(e.at && e.details.trainer.name === 'Wei Chen');
  }
  assert.deepEqual(sess[0].details.participants, [{ id: 'p104', name: 'Priya Nair', role: 'disclosure officer' }]);
  assert.deepEqual(sess[1].details.attended, [{ id: 'p104', name: 'Priya Nair', role: 'disclosure officer' }]);
  const kc = a.find((e) => e.recordType === 'Knowledge check');
  assert.match(kc.summary, /Priya Nair \(disclosure officer\) scored 4\/4 on "Continuing disclosure tracking": understands system usage/);
  assert.ok(a.some((e) => e.recordType === 'Training record' && e.actorId === 'p104'));
  assert.ok(a.some((e) => e.recordType === 'Training notice' && e.details.to.name === 'Leah Okafor'));
  const doc = a.find((e) => e.recordType === 'Documentation');
  assert.deepEqual([doc.actorName, doc.actorRole, doc.recordId], ['Priya Nair', 'disclosure officer', 'guide:disclosure officer']);
  assert.deepEqual(doc.details.reader, { id: 'p104', name: 'Priya Nair', role: 'disclosure officer' });
  // The compliance audit finds every training record type audited.
  const report = await generateComplianceReport(ctx, PEOPLE.auditor, { periodStart: '2026-12-01', periodEnd: '2026-12-10' });
  assert.equal(report.checks.find((c) => c.id === 'audit-trail').status, 'pass');
});
