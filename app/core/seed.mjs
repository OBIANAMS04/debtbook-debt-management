// Builds the starting state from demo/demo-spec.json: its fictional people, debts, bond issues, debt-service lines,
// disclosure filings and audit history. Everything is sample data, working in the demo, not in production.
//
// The demo spec does not carry three inputs the risk rules read (rate type, coverage ratio, and a rate for notes
// and loans). They are added here as invented sample values, listed in SAMPLE_RISK_INPUTS so nothing is hidden.
// The planned Series 2027 debt is left without a rate or schedule on purpose: it shows the missing-data alert.

import { fromDemoDate, fromDemoDateTime } from './util.mjs';

export const SAMPLE_RISK_INPUTS = {
  do101: { rateType: 'fixed', coverageRatio: 3.1 },
  do102: { rateType: 'fixed', coverageRatio: 1.45 },
  do103: { rateType: 'fixed', coverageRatio: 2.6 },
  do104: { rateType: 'variable', coverageRatio: 1.4, interestRate: 2.45 },
  do105: { rateType: 'fixed', coverageRatio: 2.0, interestRate: 2.0 },
  do106: { rateType: 'fixed', coverageRatio: null },
};

export function seedFromDemoSpec(spec) {
  const rows = (k) => spec.entities[k].rows;
  const people = rows('person').map((p) => ({ ...p, kind: 'human' }));
  const bonds = rows('bond_issue');
  const lines = rows('payment_schedule');

  const debts = rows('debt_obligation').map((d) => {
    const bond = bonds.find((b) => b.debt === d.id);
    const extra = SAMPLE_RISK_INPUTS[d.id] ?? {};
    return {
      id: d.id,
      name: d.name,
      debtType: d.debt_type,
      originalAmount: d.original_amount,
      outstandingBalance: d.outstanding_balance,
      issueDate: fromDemoDate(d.issue_date),
      maturityDate: fromDemoDate(d.maturity_date),
      interestRate: extra.interestRate ?? bond?.interest_rate ?? null,
      rateType: extra.rateType ?? null,
      coverageRatio: extra.coverageRatio ?? null,
      status: d.status,
      owner: d.owner,
      schedule: lines
        .filter((l) => l.debt === d.id)
        .map((l) => ({ id: l.id, dueDate: fromDemoDate(l.due_date), principalDue: l.principal_due, interestDue: l.interest_due, status: l.status }))
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
      version: 1,
      createdAt: null,
      updatedAt: null,
      sample: true,
    };
  });

  const bondIssues = bonds.map((b) => ({
    id: b.id,
    debtId: b.debt,
    seriesName: b.series_name,
    parAmount: b.par_amount,
    issueDate: fromDemoDate(b.issued_on),
    interestRate: b.interest_rate,
    finalMaturity: fromDemoDate(b.final_maturity),
    frequency: 'semiannual',
    sample: true,
  }));

  const disclosures = rows('disclosure_filing').map((f) => ({
    id: f.id,
    debtId: f.debt,
    bondId: f.bond_issue,
    filingType: f.filing_type,
    dueDate: fromDemoDate(f.due_date),
    filedOn: fromDemoDate(f.filed_on),
    status: f.status,
    sample: true,
  }));

  const name = new Map(people.map((p) => [p.id, p]));
  const audit = rows('audit_entry').map((a) => ({
    id: a.id,
    at: fromDemoDateTime(a.occurred_at),
    actorId: a.actor,
    actorName: name.get(a.actor)?.display_name ?? a.actor,
    actorRole: name.get(a.actor)?.role ?? null,
    actorKind: a.actor_kind,
    action: a.action,
    recordType: a.record_type,
    recordId: a.record_id,
    outcome: a.before_after.startsWith('Refused') ? 'refused' : 'ok',
    summary: a.before_after,
    before: null,
    after: null,
    details: { source: 'demo/demo-spec.json sample history' },
  }));

  // Release 2: the spec's sample training records and documentation items (STORY-012, STORY-017).
  const trainingRecords = (spec.entities.training_record?.rows ?? []).map((t) => ({ id: t.id, personId: t.person, course: t.course, completedOn: fromDemoDate(t.completed_on), sample: true }));
  const documents = (spec.entities.documentation_item?.rows ?? []).map((d) => ({ id: d.id, title: d.title, itemType: d.item_type, version: d.version, updatedOn: fromDemoDate(d.updated_on), owner: d.owner, sample: true }));

  return { people, debts, bonds: bondIssues, disclosures, audit, assessments: [], reports: [], financialReports: [], reminders: [], syncState: [], trainingRecords, documents };
}
