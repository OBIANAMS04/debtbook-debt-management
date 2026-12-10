// STORY-008 — Scoring mechanism for submissions and proposals (REQ-005), human in the loop.
//
// This is a transparent, deterministic, RULES-BASED STAND-IN for the AI model the full system will use. It calls no
// external AI service. Each weighted criterion has four evidence signals; a response earns a quarter of the criterion's
// weight for each signal it shows, and the matched words are quoted back as evidence, so an evaluator can see exactly why.
// Every score is advisory and waits for an evaluator. Equal totals inside a solicitation are a TIE: the ranking for those
// submissions is withheld and highlighted until a person resolves it with a written rationale. Every evaluation, tie and
// resolution is logged with the user's id, name, role and the timestamp.

import { authorize, auditBatch, logAudit } from './context.mjs';
import { ValidationError, DebtBookError, NotFoundError } from './errors.mjs';
import { nextId } from './store.mjs';
import { round2, fingerprint } from './util.mjs';

export const SCORING_METHOD = 'rubric-v1 (rules-based stand-in for the AI model: evidence matching on the response text; no external AI service is called)';
export const SCORING_ADVISORY = 'Advisory — an evaluator confirms or adjusts every score; a tie is resolved by a person.';
export const MAX_RESPONSE = 4000;

/** The weighted criteria (weights add to 100). Each signal is a list of alternative phrases; any one of them counts. */
export const SCORING_CRITERIA = [
  { id: 'experience', label: 'Texas transportation debt experience', weight: 30, signals: [['texas', 'txdot'], ['transportation', 'highway', 'mobility'], ['revenue bond', 'bond issu', 'bond series'], ['years of', 'since 19', 'since 20']] },
  { id: 'disclosure', label: 'Disclosure support', weight: 20, signals: [['emma', 'msrb'], ['continuing disclosure', '15c2-12'], ['annual report', 'event notice'], ['deadline', 'calendar', 'within 10']] },
  { id: 'approach', label: 'Approach and risk management', weight: 25, signals: [['refunding', 'refinanc'], ['rate risk', 'variable rate', 'hedg'], ['coverage', 'covenant'], ['stress test', 'scenario', 'sensitivity']] },
  { id: 'team', label: 'Team and references', weight: 25, signals: [['team', 'staff'], ['reference', 'client'], ['municipal advisor', 'registered'], ['austin', 'dallas', 'houston', 'texas office']] },
];

/** Fictional sample submissions for the demo (no real firm). D and E are worded differently but earn the same total. */
export const SAMPLE_SOLICITATION = 'FA-2027-01 Financial advisor services (sample)';
export const SAMPLE_SUBMISSIONS = [
  {
    name: 'Firm C (fictional)',
    responses: {
      experience: 'Since 2009 we have advised Texas highway and mobility programs on revenue bond issues totalling $6 billion.',
      disclosure: 'We file every annual report and event notice on EMMA and keep a continuing disclosure calendar with each deadline.',
      approach: 'We model refunding savings, run stress test scenarios on coverage covenants, and hedge variable rate exposure.',
      team: 'A registered municipal advisor team of six staff in our Austin office; five client references available.',
    },
  },
  {
    name: 'Firm D (fictional)',
    responses: {
      experience: 'We have worked with TxDOT on transportation bond series for a decade.',
      disclosure: 'Our analysts post continuing disclosure to EMMA.',
      approach: 'We evaluate refunding opportunities and covenant coverage.',
      team: 'Our team includes registered advisors; references on request.',
    },
  },
  {
    name: 'Firm E (fictional)',
    responses: {
      experience: 'Our Texas practice supports highway revenue bond issues.',
      disclosure: 'We prepare each annual report and track every deadline in a shared calendar.',
      approach: 'Our models cover rate risk and run sensitivity scenarios.',
      team: 'Dallas staff with strong client relationships.',
    },
  },
];

const blank = (v) => v == null || (typeof v === 'string' && v.trim() === '');

/** Scores one criterion. Pure. Returns { matched, points, evidence[] }. */
export function scoreCriterion(criterion, text) {
  const lower = String(text).toLowerCase();
  const evidence = [];
  let matched = 0;
  for (const alternatives of criterion.signals) {
    const hit = alternatives.find((p) => lower.includes(p));
    if (!hit) continue;
    matched += 1;
    const at = lower.indexOf(hit);
    const from = Math.max(0, lower.lastIndexOf(' ', Math.max(0, at - 18)));
    const end = lower.indexOf(' ', at + hit.length + 14);
    evidence.push(`…${String(text).slice(from, end < 0 ? undefined : end).trim()}${end < 0 ? '' : '…'}`);
  }
  return { matched, of: criterion.signals.length, points: round2((criterion.weight * matched) / criterion.signals.length), evidence };
}

export function validateSubmission({ solicitationId, name, responses }, criteria = SCORING_CRITERIA) {
  const e = [];
  const add = (field, message) => e.push({ field, message });
  if (blank(solicitationId)) add('solicitationId', 'a solicitation is required');
  if (blank(name)) add('name', 'submission name is required');
  else if (String(name).trim().length > 120) add('name', 'submission name must be 120 characters or fewer');
  const r = responses ?? {};
  for (const c of criteria) {
    if (blank(r[c.id])) add(`responses.${c.id}`, `a response for "${c.label}" is required`);
    else if (String(r[c.id]).length > MAX_RESPONSE) add(`responses.${c.id}`, `the "${c.label}" response is over ${MAX_RESPONSE} characters`);
  }
  for (const k of Object.keys(r)) if (!criteria.some((c) => c.id === k)) add(`responses.${k}`, `"${k}" is not a criterion of this solicitation`);
  return e;
}

/** The ranking of a solicitation: ties (equal totals) are highlighted and not ranked until a person resolves them. */
export function rankSolicitation(ctx, solicitationId) {
  const scores = ctx.store.read('scores').filter((s) => s.solicitationId === solicitationId).sort((a, b) => b.total - a.total || a.id.localeCompare(b.id));
  const resolutions = ctx.store.read('tieResolutions').filter((r) => r.solicitationId === solicitationId);
  const groups = new Map();
  for (const s of scores) groups.set(s.total, [...(groups.get(s.total) ?? []), s]);
  const rows = [];
  const ties = [];
  let rank = 1;
  for (const [total, group] of groups) {
    if (group.length === 1) {
      rows.push({ ...group[0], rank, tie: null });
      rank += 1;
      continue;
    }
    const key = group.map((s) => s.id).sort().join('+');
    const res = resolutions.find((r) => r.key === key);
    const tie = { key, total, scoreIds: group.map((s) => s.id), names: group.map((s) => s.name), resolved: Boolean(res), resolution: res ?? null };
    ties.push(tie);
    const ordered = res ? res.order.map((id) => group.find((s) => s.id === id)) : group;
    ordered.forEach((s, i) => rows.push({ ...s, rank: res ? rank + i : null, tie }));
    rank += group.length;
  }
  return { solicitationId, rows, ties, unresolved: ties.filter((t) => !t.resolved) };
}

/**
 * Evaluates one submission. Idempotent: the same submission with the same responses returns the existing score and
 * writes nothing; the same name with different responses is refused (withdraw it first).
 */
export function evaluateSubmission(ctx, actorId, input, { criteria = SCORING_CRITERIA } = {}) {
  const actor = authorize(ctx, actorId, 'scoring.evaluate', { action: 'score', recordType: 'Proposal score' });
  const errors = validateSubmission(input, criteria);
  const name = String(input.name ?? '').trim();
  const solicitationId = String(input.solicitationId ?? '').trim();
  const contentKey = fingerprint({ solicitationId, name, responses: input.responses ?? {} });
  const existing = ctx.store.read('scores').find((s) => s.solicitationId === solicitationId && s.name.toLowerCase() === name.toLowerCase());
  if (!errors.length && existing) {
    if (existing.contentKey === contentKey) return { score: existing, repeated: true, ranking: rankSolicitation(ctx, solicitationId) };
    errors.push({ field: 'name', message: `"${name}" was already scored (${existing.id}) with different responses; withdraw it before scoring again` });
  }
  if (errors.length) {
    logAudit(ctx, actorId, { action: 'score', recordType: 'Proposal score', outcome: 'rejected', summary: `Rejected: ${errors.map((x) => x.message).join('; ')}. Nothing was scored.`, details: { errors } });
    throw new ValidationError('Submission not scored', errors);
  }
  let results;
  try {
    results = criteria.map((c) => {
      const out = c.score ? c.score(input.responses[c.id]) : scoreCriterion(c, input.responses[c.id]);
      if (!out || !Number.isFinite(out.points)) throw new Error(`criterion "${c.id}" returned no score`);
      return { criterion: c.id, label: c.label, weight: c.weight, ...out };
    });
  } catch (err) {
    const message = `The scoring model failed on "${name}": ${err.message}. No score was given; score it by hand or try again.`;
    logAudit(ctx, actorId, { action: 'score', recordType: 'Proposal score', outcome: 'failed', summary: message });
    throw new DebtBookError('scoring-failure', message);
  }
  const at = ctx.now().toISOString();
  const score = {
    id: nextId(ctx.store.read('scores'), 'sc-', 4),
    solicitationId,
    name,
    contentKey,
    criteria: results,
    total: round2(results.reduce((t, r) => t + r.points, 0)),
    method: SCORING_METHOD,
    advisory: SCORING_ADVISORY,
    reviewStatus: 'awaiting evaluator',
    evaluatedAt: at,
    evaluatedBy: { id: actorId, name: actor.display_name, role: actor.role },
  };
  const before = rankSolicitation(ctx, solicitationId);
  const batch = auditBatch(ctx, actorId);
  batch.add({ action: 'score', recordType: 'Proposal score', recordId: score.id, summary: `${actor.display_name} (${actor.role}, ${actorId}) evaluated "${name}" for ${solicitationId}: ${score.total} of 100 — advisory, awaiting an evaluator`, after: { total: score.total, byCriterion: Object.fromEntries(results.map((r) => [r.criterion, r.points])) }, details: { method: SCORING_METHOD, evaluatedBy: score.evaluatedBy } });
  ctx.store.write([{ collection: 'scores', record: score }, ...batch.ops]);
  const ranking = rankSolicitation(ctx, solicitationId);
  const newTie = ranking.unresolved.find((t) => t.scoreIds.includes(score.id) && !before.ties.some((b) => b.key === t.key));
  if (newTie) {
    logAudit(ctx, actorId, { action: 'score', recordType: 'Proposal score', recordId: newTie.key, outcome: 'alert', summary: `Tie in ${solicitationId}: ${newTie.names.join(' and ')} each scored ${newTie.total}. Highlighted for manual resolution; no rank is given until a person resolves it.`, details: { tie: newTie.scoreIds } });
  }
  return { score, repeated: false, ranking };
}

/** A person resolves a tie by putting the tied submissions in order, with a written rationale. Audited. */
export function resolveTie(ctx, actorId, solicitationId, { order, rationale }) {
  const actor = authorize(ctx, actorId, 'scoring.resolve', { action: 'resolve', recordType: 'Proposal score' });
  const tie = rankSolicitation(ctx, solicitationId).unresolved.find((t) => Array.isArray(order) && [...order].sort().join('+') === t.key);
  const errors = [];
  if (!tie) errors.push({ field: 'order', message: 'the order must list exactly the submissions in one unresolved tie' });
  if (blank(rationale) || String(rationale).trim().length < 10) errors.push({ field: 'rationale', message: 'a rationale of at least 10 characters is required' });
  if (errors.length) {
    logAudit(ctx, actorId, { action: 'resolve', recordType: 'Proposal score', outcome: 'rejected', summary: `Rejected tie resolution: ${errors.map((x) => x.message).join('; ')}.` });
    if (!tie && !ctx.store.read('scores').some((s) => s.solicitationId === solicitationId)) throw new NotFoundError(`There are no scores for ${solicitationId}.`);
    throw new ValidationError('Tie not resolved', errors);
  }
  const record = { id: nextId(ctx.store.read('tieResolutions'), 'tr-', 4), key: tie.key, solicitationId, order, rationale: String(rationale).trim(), resolvedAt: ctx.now().toISOString(), resolvedBy: { id: actorId, name: actor.display_name, role: actor.role } };
  const names = order.map((id) => tie.names[tie.scoreIds.indexOf(id)]);
  const batch = auditBatch(ctx, actorId);
  batch.add({ action: 'resolve', recordType: 'Proposal score', recordId: record.id, summary: `${actor.display_name} (${actorId}) resolved the ${tie.total}-point tie: ${names.join(' ahead of ')}. Rationale: ${record.rationale}`, after: { order }, details: { tie: tie.key, resolvedBy: record.resolvedBy } });
  ctx.store.write([{ collection: 'tieResolutions', record }, ...batch.ops]);
  return { resolution: record, ranking: rankSolicitation(ctx, solicitationId) };
}
