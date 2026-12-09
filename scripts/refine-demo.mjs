#!/usr/bin/env node
/*
 * Turn the demo kit's floor into one believable day (STORY-900, Step 3).
 *
 *   node docs/demo-kit/scaffold-demo-spec.mjs --repo . --out demo/demo-spec.json   (the floor, once)
 *   node scripts/refine-demo.mjs                                                    (this: rerunnable)
 *
 * Reads demo/demo-spec.json, keeps what the kit derived from the plan and the approved data model
 * (each entity's fields, `people`, `systems`, `source`), and replaces the generic sample with one
 * scenario. Only demo/demo-spec.json is written; the engine (demo/index.html) is never edited.
 *
 * THE MOMENT: Wednesday 9 December 2026, 10:40 AM. Elena Ruiz, a TxDOT debt manager, opens the
 * debt book. Just finished: the 1 Dec interest payment on Series 2021A. In progress: the 2021A
 * annual disclosure report. Gone wrong: the Series 2020B rating-change notice is overdue. Waiting
 * on her: an AI-assisted risk review of 2020B; accepting or overriding it also releases the 2027
 * forecast for that debt, which was held until a person reviewed the risk.
 *
 * Everything here is sample data: invented people (@example.com is not used because the data
 * model holds no email), invented amounts, and generic system names. Nothing is a real TxDOT record.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const specPath = path.join(root, 'demo', 'demo-spec.json');
const floor = JSON.parse(fs.readFileSync(specPath, 'utf8'));
const E = floor.entities;
const field = (ent, key) => E[ent].fields.find((f) => f.key === key);

// ---- field presentation: words, tones and order (the fields themselves come from the data model) ----
Object.assign(field('debt_obligation', 'status'), { tones: { draft: 'attention', active: 'ok' } });
Object.assign(field('payment_schedule', 'status'), { tones: { paid: 'ok', late: 'strong' } });
Object.assign(field('disclosure_filing', 'status'), { tones: { filed: 'ok', overdue: 'strong' } });
Object.assign(field('risk_assessment', 'risk_level'), { tones: { low: 'ok', high: 'strong' } });
Object.assign(field('risk_assessment', 'review_status'), { tones: { 'awaiting review': 'attention', accepted: 'ok' } });
Object.assign(field('system_integration', 'status'), { tones: { active: 'ok', failing: 'strong' } });
Object.assign(field('bond_issue', 'interest_rate'), { unit: '%', label: 'Interest rate' });
Object.assign(field('forecast', 'debt'), { empty: 'Whole portfolio' });
Object.assign(field('bond_issue', 'issued_on'), { empty: 'Not issued' });
Object.assign(field('forecast', 'reviewed_by'), { empty: 'Held for review' });
Object.assign(field('risk_assessment', 'reviewed_by'), { empty: 'Waiting on a person' });
Object.assign(field('disclosure_filing', 'filed_on'), { empty: 'Not filed' });
Object.assign(field('disclosure_filing', 'bond_issue'), { empty: 'Whole debt' });
Object.assign(field('training_record', 'completed_on'), { empty: 'Not completed' });
// A filing is filed BEFORE it is due, so the date pair reads filed_on -> due_date (contract rule 7:
// two dates of one type, in declaration order, never run backwards).
{
  const fs_ = E.disclosure_filing.fields;
  const i = fs_.findIndex((f) => f.key === 'filed_on');
  const [filed] = fs_.splice(i, 1);
  fs_.splice(fs_.findIndex((f) => f.key === 'due_date'), 0, filed);
}

const label = (ent, l, p, title, columns) => Object.assign(E[ent], { label: l, plural: p }, title ? { title } : {}, columns ? { columns } : {});
label('person', 'Person', 'People', '{display_name}');
label('debt_obligation', 'Debt', 'Debts', 'name', ['debt_type', 'outstanding_balance', 'maturity_date', 'status', 'owner']);
label('bond_issue', 'Bond issue', 'Bond issues', '{series_name}', ['debt', 'par_amount', 'interest_rate', 'issued_on', 'final_maturity']);
label('payment_schedule', 'Debt-service line', 'Debt-service calendar', '{debt} · {due_date}', ['due_date', 'principal_due', 'interest_due', 'status']);
label('payment', 'Payment', 'Payments', '{schedule_line}', ['paid_on', 'amount_paid', 'recorded_by']);
label('disclosure_filing', 'Disclosure filing', 'Disclosure filings', '{filing_type} · {debt}', ['bond_issue', 'due_date', 'filed_on', 'status']);
label('disclosure_reminder', 'Reminder', 'Disclosure reminders', '{filing} · {send_at}', ['recipient', 'sent']);
// Plural "GASB accounting" (no s) on purpose: the engine names the cover's work after the alphabetically first
// entity, which is this one, and the events are about debts. A non-plural sends the cover to "items of work".
label('accounting_schedule_entry', 'Accounting line', 'GASB accounting', '{accounting_line} · {debt}', ['period_end', 'amount', 'reporting_basis']);
label('forecast', 'Forecast', 'Forecasts', '{debt} · {period_start}', ['period_end', 'projected_debt_service', 'ai_assisted', 'reviewed_by']);
label('risk_assessment', 'Risk review', 'Risk reviews', '{debt} · {risk_level} risk', ['risk_level', 'generated_on', 'review_status', 'reviewed_by']);
label('proposal_score', 'Proposal score', 'Proposal scoring', '{submission_name} · {criterion}', ['weight', 'score', 'scored_by']);
label('report', 'Report', 'Reports', 'title', ['report_type', 'generated_on', 'requested_by']);
label('audit_entry', 'Log line', 'Activity log', '{record_type} · {occurred_at}', ['actor', 'action', 'record_id', 'before_after']);
label('system_integration', 'Connection', 'Connections', 'system_name', ['purpose', 'secure_transmission', 'last_exchange_at', 'status']);
label('training_record', 'Training record', 'Training', '{person} · {course}', ['course', 'completed_on']);
label('documentation_item', 'Document', 'Documentation', 'title', ['item_type', 'version', 'updated_on', 'owner']);

// ---- the sample: one moment, every row consistent with it ----
const rows = {
  person: [
    { id: 'p101', display_name: 'Elena Ruiz', role: 'debt manager', organization: 'TxDOT', identity_reference: 'idm-40121', active: true },
    { id: 'p102', display_name: 'Noor Tanaka', role: 'debt manager', organization: 'TxDOT', identity_reference: 'idm-40138', active: true },
    { id: 'p103', display_name: 'Marcus Bell', role: 'finance analyst', organization: 'TxDOT', identity_reference: 'idm-40177', active: true },
    { id: 'p104', display_name: 'Priya Nair', role: 'disclosure officer', organization: 'TxDOT', identity_reference: 'idm-40190', active: true },
    { id: 'p105', display_name: 'Tomas Vega', role: 'risk reviewer', organization: 'TxDOT', identity_reference: 'idm-40212', active: true },
    { id: 'p106', display_name: 'Leah Okafor', role: 'auditor', organization: 'TxDOT', identity_reference: 'idm-40233', active: true },
    { id: 'p107', display_name: 'Wei Chen', role: 'administrator', organization: 'TxDOT', identity_reference: 'idm-40250', active: true },
    { id: 'p108', display_name: 'Sam Quinn', role: 'vendor staff', organization: 'vendor', identity_reference: 'idm-v-0071', active: true },
    { id: 'p109', display_name: 'Dara Flores', role: 'vendor staff', organization: 'vendor', identity_reference: 'idm-v-0064', active: false },
  ],
  debt_obligation: [
    { id: 'do101', name: 'State Highway Fund Revenue Bonds, Series 2019', debt_type: 'bond', original_amount: 940000000, outstanding_balance: 702150000, issue_date: 'Mar 14, 2019', maturity_date: 'Apr 1, 2044', status: 'active', owner: 'p101' },
    { id: 'do102', name: 'Mobility Fund Bonds, Series 2020B', debt_type: 'bond', original_amount: 410000000, outstanding_balance: 356800000, issue_date: 'Oct 6, 2020', maturity_date: 'Oct 1, 2045', status: 'active', owner: 'p101' },
    { id: 'do103', name: 'State Highway Fund Revenue Bonds, Series 2021A', debt_type: 'bond', original_amount: 1150000000, outstanding_balance: 1042300000, issue_date: 'Jun 3, 2021', maturity_date: 'Apr 1, 2046', status: 'active', owner: 'p101' },
    { id: 'do104', name: 'Commercial Paper Notes, Program 2023', debt_type: 'note', original_amount: 300000000, outstanding_balance: 175000000, issue_date: 'Feb 15, 2023', maturity_date: 'Feb 15, 2028', status: 'active', owner: 'p102' },
    { id: 'do105', name: 'Central Texas Corridor Loan, 2016', debt_type: 'loan', original_amount: 120000000, outstanding_balance: 0, issue_date: 'Aug 1, 2016', maturity_date: 'Aug 1, 2026', status: 'paid off', owner: 'p102' },
    { id: 'do106', name: 'Mobility Fund Bonds, Series 2027 (planned)', debt_type: 'bond', original_amount: 500000000, outstanding_balance: 0, issue_date: 'Mar 2, 2027', maturity_date: 'Mar 1, 2052', status: 'draft', owner: 'p101' },
  ],
  bond_issue: [
    { id: 'bi101', debt: 'do101', series_name: 'Series 2019', par_amount: 940000000, issued_on: 'Mar 14, 2019', interest_rate: 4.0, final_maturity: 'Apr 1, 2044' },
    { id: 'bi102', debt: 'do102', series_name: 'Series 2020B', par_amount: 410000000, issued_on: 'Oct 6, 2020', interest_rate: 3.25, final_maturity: 'Oct 1, 2045' },
    { id: 'bi103', debt: 'do103', series_name: 'Series 2021A', par_amount: 1150000000, issued_on: 'Jun 3, 2021', interest_rate: 3.5, final_maturity: 'Apr 1, 2046' },
    { id: 'bi104', debt: 'do106', series_name: 'Series 2027 (planned)', par_amount: 500000000, issued_on: null, interest_rate: null, final_maturity: 'Mar 1, 2052' },
  ],
  payment_schedule: [
    { id: 'ps101', debt: 'do103', due_date: 'Dec 1, 2026', principal_due: 0, interest_due: 18240625, status: 'paid' },
    { id: 'ps102', debt: 'do101', due_date: 'Oct 1, 2026', principal_due: 21500000, interest_due: 14043000, status: 'paid' },
    { id: 'ps103', debt: 'do102', due_date: 'Oct 1, 2026', principal_due: 9800000, interest_due: 5797750, status: 'paid' },
    { id: 'ps104', debt: 'do104', due_date: 'Dec 15, 2026', principal_due: 25000000, interest_due: 612500, status: 'upcoming' },
    { id: 'ps105', debt: 'do101', due_date: 'Apr 1, 2027', principal_due: 22400000, interest_due: 13613000, status: 'upcoming' },
    { id: 'ps106', debt: 'do102', due_date: 'Apr 1, 2027', principal_due: 0, interest_due: 5638500, status: 'upcoming' },
    { id: 'ps107', debt: 'do103', due_date: 'Apr 1, 2027', principal_due: 31700000, interest_due: 18240625, status: 'upcoming' },
    { id: 'ps108', debt: 'do105', due_date: 'Aug 1, 2026', principal_due: 12000000, interest_due: 240000, status: 'paid' },
  ],
  payment: [
    { id: 'pay101', schedule_line: 'ps101', paid_on: 'Dec 1, 2026', amount_paid: 18240625, recorded_by: 'p103' },
    { id: 'pay102', schedule_line: 'ps102', paid_on: 'Oct 1, 2026', amount_paid: 35543000, recorded_by: 'p103' },
    { id: 'pay103', schedule_line: 'ps103', paid_on: 'Oct 1, 2026', amount_paid: 15597750, recorded_by: 'p103' },
    { id: 'pay104', schedule_line: 'ps108', paid_on: 'Aug 1, 2026', amount_paid: 12240000, recorded_by: 'p103' },
  ],
  disclosure_filing: [
    { id: 'df101', debt: 'do101', bond_issue: 'bi101', filing_type: 'annual report', filed_on: 'Dec 4, 2026', due_date: 'Dec 15, 2026', status: 'filed' },
    { id: 'df102', debt: 'do103', bond_issue: 'bi103', filing_type: 'annual report', filed_on: null, due_date: 'Dec 31, 2026', status: 'in progress' },
    { id: 'df103', debt: 'do102', bond_issue: 'bi102', filing_type: 'event notice', filed_on: null, due_date: 'Dec 8, 2026', status: 'overdue' },
    { id: 'df104', debt: 'do104', bond_issue: null, filing_type: 'other', filed_on: null, due_date: 'Jan 15, 2027', status: 'not started' },
    { id: 'df105', debt: 'do105', bond_issue: null, filing_type: 'event notice', filed_on: 'Aug 5, 2026', due_date: 'Aug 14, 2026', status: 'filed' },
  ],
  disclosure_reminder: [
    { id: 'dr101', filing: 'df103', send_at: 'Dec 1, 2026, 9:00 AM', recipient: 'p104', sent: true },
    { id: 'dr102', filing: 'df103', send_at: 'Dec 7, 2026, 9:00 AM', recipient: 'p104', sent: true },
    { id: 'dr103', filing: 'df101', send_at: 'Dec 1, 2026, 9:00 AM', recipient: 'p104', sent: true },
    { id: 'dr104', filing: 'df102', send_at: 'Dec 17, 2026, 9:00 AM', recipient: 'p104', sent: false },
  ],
  accounting_schedule_entry: [
    { id: 'ase101', debt: 'do103', period_end: 'Nov 30, 2026', accounting_line: 'Interest expense', amount: 3040104, reporting_basis: 'GASB, accrual basis' },
    { id: 'ase102', debt: 'do101', period_end: 'Nov 30, 2026', accounting_line: 'Interest expense', amount: 2340500, reporting_basis: 'GASB, accrual basis' },
    { id: 'ase103', debt: 'do102', period_end: 'Nov 30, 2026', accounting_line: 'Interest expense', amount: 966292, reporting_basis: 'GASB, accrual basis' },
    { id: 'ase104', debt: 'do101', period_end: 'Oct 31, 2026', accounting_line: 'Principal reduction', amount: 21500000, reporting_basis: 'GASB, accrual basis' },
  ],
  forecast: [
    { id: 'fc101', debt: 'do102', period_start: 'Jan 1, 2027', period_end: 'Dec 31, 2027', projected_debt_service: 31200000, generated_on: 'Dec 9, 2026, 7:25 AM', ai_assisted: true, reviewed_by: null },
    { id: 'fc102', debt: null, period_start: 'Jan 1, 2027', period_end: 'Dec 31, 2027', projected_debt_service: 214500000, generated_on: 'Dec 8, 2026, 4:30 PM', ai_assisted: true, reviewed_by: 'p103' },
    { id: 'fc103', debt: 'do101', period_start: 'Jan 1, 2027', period_end: 'Dec 31, 2027', projected_debt_service: 71500000, generated_on: 'Dec 8, 2026, 4:30 PM', ai_assisted: false, reviewed_by: 'p103' },
  ],
  risk_assessment: [
    { id: 'ra101', debt: 'do102', risk_level: 'high', rationale: 'A rating agency placed Series 2020B on watch on Nov 24. The event notice for it was due Dec 8 and is not filed, and the 2027 forecast for this debt still assumes the current rating.', generated_on: 'Dec 9, 2026, 7:20 AM', review_status: 'awaiting review', reviewed_by: null },
    { id: 'ra102', debt: 'do101', risk_level: 'low', rationale: 'Fixed rate, level debt service, and pledged revenue well above the coverage the bond covenant requires.', generated_on: 'Dec 2, 2026, 7:20 AM', review_status: 'accepted', reviewed_by: 'p105' },
    { id: 'ra103', debt: 'do104', risk_level: 'medium', rationale: 'Notes roll over every 90 days; a failed rollover would draw on the liquidity line. Reviewer lowered the AI rating from high after checking the line is in place.', generated_on: 'Dec 2, 2026, 7:22 AM', review_status: 'overridden', reviewed_by: 'p105' },
    { id: 'ra104', debt: 'do103', risk_level: 'low', rationale: 'Fixed rate; the Dec 1 interest payment was made on time and the annual report is under way.', generated_on: 'Dec 2, 2026, 7:24 AM', review_status: 'accepted', reviewed_by: 'p105' },
  ],
  proposal_score: [
    { id: 'psc101', submission_name: 'Financial advisor services, Firm A', criterion: 'Texas transportation debt experience', weight: 30, score: 26, scored_by: 'p103' },
    { id: 'psc102', submission_name: 'Financial advisor services, Firm A', criterion: 'Disclosure support', weight: 20, score: 15, scored_by: 'p103' },
    { id: 'psc103', submission_name: 'Financial advisor services, Firm B', criterion: 'Texas transportation debt experience', weight: 30, score: 21, scored_by: 'p103' },
    { id: 'psc104', submission_name: 'Financial advisor services, Firm B', criterion: 'Disclosure support', weight: 20, score: 18, scored_by: 'p103' },
  ],
  report: [
    { id: 'rp101', title: 'Debt portfolio summary, November 2026', report_type: 'portfolio', generated_on: 'Dec 1, 2026, 8:00 AM', requested_by: 'p101' },
    { id: 'rp102', title: 'GASB debt schedules, period ending Nov 30', report_type: 'GASB', generated_on: 'Dec 7, 2026, 2:10 PM', requested_by: 'p103' },
    { id: 'rp103', title: 'Continuing disclosure status, Dec 9', report_type: 'disclosure', generated_on: 'Dec 9, 2026, 7:30 AM', requested_by: 'p104' },
    { id: 'rp104', title: 'Audit preparation pack, FY2026', report_type: 'audit preparation', generated_on: 'Nov 20, 2026, 10:00 AM', requested_by: 'p106' },
  ],
  audit_entry: [
    { id: 'ae101', occurred_at: 'Dec 9, 2026, 10:32 AM', actor: 'p101', action: 'view', record_type: 'Risk review', record_id: 'ra101', before_after: 'Opened the Series 2020B risk review', actor_kind: 'human' },
    { id: 'ae102', occurred_at: 'Dec 9, 2026, 9:58 AM', actor: 'p109', action: 'view', record_type: 'Debt-service line', record_id: 'ps104', before_after: 'Refused: the account is deactivated in TxDOT identity management. Nothing was shown.', actor_kind: 'human' },
    { id: 'ae103', occurred_at: 'Dec 9, 2026, 9:40 AM', actor: 'p104', action: 'update', record_type: 'Disclosure filing', record_id: 'df102', before_after: 'Status: not started to in progress', actor_kind: 'human' },
    { id: 'ae104', occurred_at: 'Dec 8, 2026, 5:05 PM', actor: 'p103', action: 'approve', record_type: 'Forecast', record_id: 'fc102', before_after: 'Reviewed the 2027 portfolio forecast', actor_kind: 'human' },
    { id: 'ae105', occurred_at: 'Dec 8, 2026, 9:10 AM', actor: 'p104', action: 'view', record_type: 'Disclosure filing', record_id: 'df103', before_after: 'Opened after the second reminder', actor_kind: 'human' },
    { id: 'ae106', occurred_at: 'Dec 8, 2026, 4:10 PM', actor: 'p101', action: 'update', record_type: 'Debt', record_id: 'do106', before_after: 'Par amount: 550,000,000 back to 500,000,000 after finance review', actor_kind: 'human' },
    { id: 'ae107', occurred_at: 'Dec 4, 2026, 3:20 PM', actor: 'p104', action: 'update', record_type: 'Disclosure filing', record_id: 'df101', before_after: 'Status: in progress to filed; filed on Dec 4', actor_kind: 'human' },
    { id: 'ae108', occurred_at: 'Dec 1, 2026, 11:06 AM', actor: 'p103', action: 'update', record_type: 'Debt-service line', record_id: 'ps101', before_after: 'Status: upcoming to paid', actor_kind: 'human' },
    { id: 'ae109', occurred_at: 'Dec 1, 2026, 11:05 AM', actor: 'p103', action: 'create', record_type: 'Payment', record_id: 'pay101', before_after: 'Recorded 18,240,625.00 USD against the Dec 1 interest line', actor_kind: 'human' },
    { id: 'ae110', occurred_at: 'Nov 30, 2026, 2:00 PM', actor: 'p101', action: 'create', record_type: 'Debt', record_id: 'do106', before_after: 'Draft created: Mobility Fund Bonds, Series 2027', actor_kind: 'human' },
  ],
  system_integration: [
    { id: 'si101', system_name: 'TxDOT financial system (general ledger)', purpose: 'financial data exchange', secure_transmission: true, last_exchange_at: 'Dec 9, 2026, 6:00 AM', status: 'active' },
    { id: 'si102', system_name: 'TxDOT identity management', purpose: 'identity management', secure_transmission: true, last_exchange_at: 'Dec 9, 2026, 9:58 AM', status: 'active' },
    { id: 'si103', system_name: 'Treasury cash-management feed', purpose: 'financial data exchange', secure_transmission: true, last_exchange_at: 'Dec 8, 2026, 6:00 AM', status: 'failing' },
  ],
  training_record: [
    { id: 'tr101', person: 'p101', course: 'Debt case files and risk reviews', completed_on: 'Dec 2, 2026' },
    { id: 'tr102', person: 'p104', course: 'Continuing disclosure tracking', completed_on: 'Dec 3, 2026' },
    { id: 'tr103', person: 'p108', course: 'Security and data handling for vendor staff', completed_on: 'Nov 30, 2026' },
    { id: 'tr104', person: 'p106', course: 'Audit preparation pack', completed_on: null },
  ],
  documentation_item: [
    { id: 'doc101', title: 'Debt book user guide', item_type: 'user guide', version: '1.3', updated_on: 'Dec 7, 2026', owner: 'p107' },
    { id: 'doc102', title: 'Architecture summary', item_type: 'architecture summary', version: '1.0', updated_on: 'Nov 20, 2026', owner: 'p107' },
    { id: 'doc103', title: 'Release note: disclosure reminders', item_type: 'release note', version: '1.3.0', updated_on: 'Dec 7, 2026', owner: 'p107' },
    { id: 'doc104', title: 'Disclosure officer quick guide', item_type: 'user guide', version: '1.1', updated_on: 'Dec 3, 2026', owner: 'p104' },
  ],
};
for (const [k, r] of Object.entries(rows)) {
  if (!E[k]) throw new Error(`no entity ${k} in the floor`);
  E[k].rows = r;
}

// ---- the timeline: who did what, what caused what, and what is waiting on a person ----
const ELENA = { type: 'human', id: 'p101', label: 'Elena Ruiz, debt manager', verified: false };
const PRIYA = { type: 'human', id: 'p104', label: 'Priya Nair, disclosure officer', verified: false };
const MARCUS = { type: 'human', id: 'p103', label: 'Marcus Bell, finance analyst', verified: false };
const sys = (id, labelText) => ({ type: 'system', id, label: labelText, verified: false });
const REMINDERS = sys('disclosure-reminders', 'Disclosure reminder job');
const RISK = sys('risk-assessment', 'Risk assessment job (AI-assisted)');
const FORECAST = sys('forecasting', 'Forecasting job (AI-assisted)');
const LEDGER = sys('txdot-integration', 'TxDOT integration job');
const IDENTITY = sys('security', 'Security protocols');
const ev = (o) => ({
  trace_id: `trace-${o.work_id}`, parent_event_id: null, human_owner_id: 'p101', risk_level: 'low', autonomy_tier: 'A3',
  evidence_refs: [], policy_refs: [], approval: { required: false, status: 'not_required', assigned_to: null },
  side_effects: [], reversible: true, recovery_ref: null, environment: 'demo', ...o,
});
const events = [
  ev({ event_id: 'e101', occurred_at: '2026-11-30T20:00:00Z', work_id: 'do106', actor: ELENA, autonomy_tier: 'A0', action: 'Created the Series 2027 bonds as a draft debt', status: 'succeeded', reason_summary: 'The planned 2027 issue needs a record before its schedule can be modelled.', evidence_refs: ['audit_entry ae110'], policy_refs: ['REQ-001'], side_effects: ['A draft debt record'] }),
  ev({ event_id: 'e102', occurred_at: '2026-12-01T17:05:00Z', work_id: 'do103', actor: MARCUS, human_owner_id: 'p103', autonomy_tier: 'A0', action: 'Recorded the Dec 1 interest payment on Series 2021A', status: 'succeeded', reason_summary: 'The paying agent confirmed the wire.', evidence_refs: ['payment pay101'], policy_refs: ['REQ-009', 'REQ-010'], side_effects: ['A payment record'], recovery_ref: 'audit_entry ae109' }),
  ev({ event_id: 'e103', occurred_at: '2026-12-01T17:06:00Z', work_id: 'do103', parent_event_id: 'e102', actor: LEDGER, action: 'Marked the Dec 1 debt-service line paid', status: 'succeeded', reason_summary: 'A payment for the full amount now points at this line.', evidence_refs: ['payment_schedule ps101'], policy_refs: ['REQ-009', 'REQ-010'] }),
  ev({ event_id: 'e104', occurred_at: '2026-12-04T21:20:00Z', work_id: 'do101', actor: PRIYA, human_owner_id: 'p104', autonomy_tier: 'A0', action: 'Filed the Series 2019 annual report', status: 'succeeded', reason_summary: 'Filed eleven days before it was due.', evidence_refs: ['disclosure_filing df101'], policy_refs: ['REQ-014'], side_effects: ['The filing on the public disclosure record'], reversible: false, recovery_ref: 'disclosure_filing df101' }),
  ev({ event_id: 'e105', occurred_at: '2026-12-07T15:00:00Z', work_id: 'do102', actor: REMINDERS, action: 'Sent the second reminder for the Series 2020B event notice', status: 'succeeded', reason_summary: 'The notice was due in one day and still not started.', evidence_refs: ['disclosure_reminder dr102'], policy_refs: ['REQ-014'], side_effects: ['A reminder to Priya Nair'] }),
  ev({ event_id: 'e106', occurred_at: '2026-12-08T22:10:00Z', work_id: 'do106', parent_event_id: 'e101', actor: ELENA, autonomy_tier: 'A0', action: 'Set the Series 2027 par amount to 550,000,000 USD', status: 'reverted', reason_summary: 'Finance review kept the planned issue at 500,000,000 USD.', evidence_refs: ['audit_entry ae106'], policy_refs: ['REQ-001'], recovery_ref: 'audit_entry ae106' }),
  ev({ event_id: 'e107', occurred_at: '2026-12-09T06:00:00Z', work_id: 'do102', parent_event_id: 'e105', actor: REMINDERS, risk_level: 'medium', action: 'Marked the Series 2020B event notice overdue', status: 'succeeded', reason_summary: 'Its due date, Dec 8, passed with nothing filed.', evidence_refs: ['disclosure_filing df103'], policy_refs: ['REQ-014'] }),
  ev({ event_id: 'e108', occurred_at: '2026-12-09T12:00:00Z', work_id: 'do101', parent_event_id: 'e104', actor: LEDGER, action: 'Sent the Series 2019 debt-service lines to the TxDOT financial system', status: 'succeeded', reason_summary: 'The nightly exchange, over the secure channel.', evidence_refs: ['system_integration si101'], policy_refs: ['REQ-006', 'REQ-004', 'REQ-017'], side_effects: ['Lines posted to the general ledger'] }),
  ev({ event_id: 'e109', occurred_at: '2026-12-09T12:00:00Z', work_id: 'do104', actor: LEDGER, risk_level: 'medium', action: 'Pulled the cash-management feed for the Dec 15 note payment', status: 'failed', reason_summary: 'The feed did not answer on its secure channel, and the job does not fall back to an unsecured one.', evidence_refs: ['system_integration si103'], policy_refs: ['REQ-006', 'REQ-017'], recovery_ref: 'system_integration si103' }),
  ev({ event_id: 'e110', occurred_at: '2026-12-09T13:20:00Z', work_id: 'do102', parent_event_id: 'e107', actor: RISK, risk_level: 'high', action: 'Rated Series 2020B high risk and sent it for review', status: 'proposed', reason_summary: 'Rating watch, an overdue notice, and a forecast that assumes the current rating.', evidence_refs: ['risk_assessment ra101'], policy_refs: ['REQ-002'], approval: { required: true, status: 'pending', assigned_to: 'Elena Ruiz' } }),
  ev({ event_id: 'e111', occurred_at: '2026-12-09T13:25:00Z', work_id: 'do102', parent_event_id: 'e110', actor: FORECAST, risk_level: 'medium', action: 'Refreshed the 2027 forecast for Series 2020B and held it for the risk review', status: 'queued', reason_summary: 'A forecast counts only after a person has reviewed the risk behind it.', evidence_refs: ['forecast fc101'], policy_refs: ['REQ-019', 'REQ-002'], approval: { required: true, status: 'pending', assigned_to: 'Elena Ruiz' } }),
  ev({ event_id: 'e112', occurred_at: '2026-12-09T15:40:00Z', work_id: 'do103', actor: PRIYA, human_owner_id: 'p104', autonomy_tier: 'A0', action: 'Started the Series 2021A annual report', status: 'executing', reason_summary: 'Due Dec 31; the reminder job will write again on Dec 17.', evidence_refs: ['disclosure_filing df102'], policy_refs: ['REQ-014'] }),
  ev({ event_id: 'e113', occurred_at: '2026-12-09T15:58:00Z', work_id: 'do104', actor: IDENTITY, risk_level: 'high', action: 'Refused a deactivated vendor account that asked for the Dec 15 note payment line', status: 'succeeded', reason_summary: 'TxDOT identity management reports the account as deactivated.', evidence_refs: ['audit_entry ae102'], policy_refs: ['REQ-007', 'REQ-004', 'REQ-017'], side_effects: [], reversible: false }),
  ev({ event_id: 'e114', occurred_at: '2026-12-09T16:32:00Z', work_id: 'do102', parent_event_id: 'e110', actor: ELENA, autonomy_tier: 'A0', action: 'Opened the Series 2020B risk review', status: 'executing', reason_summary: 'The review is hers, and the forecast waits on it.', evidence_refs: ['audit_entry ae101'], policy_refs: ['REQ-002'] }),
];

// ---- screens ----
const S = floor.screens;
const keep = (id) => S[id];
const screens = {
  case: { type: 'casefile', title: 'Debt case file', entity: 'debt_obligation', subject: 'do102', from: ['STORY-010', 'STORY-019'], release: 'r2' },
  approvals: {
    type: 'queue', title: 'Reviews waiting on you', subtitle: 'An AI-assisted risk review counts only after a person accepts or overrides it.', from: ['STORY-002', 'STORY-007'], release: 'r0',
    entity: 'risk_assessment', pending: { review_status: 'awaiting review' }, card_title: '{debt}', summary: '{rationale}', facts: ['risk_level', 'generated_on'],
    rule: 'An AI risk rating is a proposal. It counts, and the forecast it feeds is released, only after a person reviews it.',
    columns: ['debt', 'risk_level', 'review_status', 'reviewed_by'],
    actions: [
      { label: 'Accept the rating', tone: 'primary', when: { review_status: 'awaiting review' }, set: { review_status: 'accepted', reviewed_by: 'p101' },
        also: [{ entity: 'forecast', where: { debt: '{debt}', reviewed_by: null }, set: { reviewed_by: 'p101' } }],
        log: 'Accepted the {risk_level} risk rating for {debt}; the 2027 forecast for it is released.', toast: 'Rating accepted. The 2027 forecast for this debt is now reviewed.' },
      { label: 'Override it', when: { review_status: 'awaiting review' }, set: { review_status: 'overridden', reviewed_by: 'p101' },
        also: [{ entity: 'forecast', where: { debt: '{debt}', reviewed_by: null }, set: { reviewed_by: 'p101' } }],
        log: 'Overrode the AI risk rating for {debt}; the 2027 forecast for it is released with the override noted.', toast: 'Overridden. The forecast is released with your rating.' },
    ],
  },
  today: {
    type: 'home', title: 'Good morning, Elena', subtitle: 'What is due, what slipped, and what is waiting on you across the TxDOT debt book.', from: ['STORY-003', 'STORY-019'], release: 'r0',
    blocks: [
      { type: 'counts', items: [
        { label: 'Reviews waiting on you', hint: 'AI risk ratings to accept or override', entity: 'risk_assessment', where: { review_status: 'awaiting review' }, to: 'approvals', tone: 'attention' },
        { label: 'Disclosures overdue', hint: 'Past their due date, not filed', entity: 'disclosure_filing', where: { status: 'overdue' }, to: 'disclosure-filings', tone: 'attention' },
        { label: 'Debt-service lines coming due', hint: 'Upcoming principal and interest', entity: 'payment_schedule', where: { status: 'upcoming' }, to: 'payment-schedules' },
        { label: 'Active debts', hint: 'Bonds, notes and loans outstanding', entity: 'debt_obligation', where: { status: 'active' }, to: 'debt-obligations' },
      ] },
      { type: 'queue', queue: 'approvals', limit: 3 },
      { type: 'list', title: 'Disclosures still open', entity: 'disclosure_filing', where: { status: ['overdue', 'in progress', 'not started'] }, columns: ['due_date', 'status'], limit: 5, more: 'disclosure-filings' },
      { type: 'feed', title: 'What happened', feed: 'activity', limit: 6, note: 'People sign every line; jobs appear in the timeline above.' },
    ],
  },
  'debt-obligations': { ...keep('debt-obligations'), title: 'Debts', subtitle: 'Every bond, note and loan, with its balance, maturity and owner.', columns: E.debt_obligation.columns, from: ['STORY-001', 'STORY-010', 'STORY-019'] },
  'payment-schedules': { ...keep('payment-schedules'), title: 'Debt-service calendar', subtitle: 'Each principal and interest line, and whether it has been paid.', from: ['STORY-001', 'STORY-010'], release: 'r0' },
  'disclosure-filings': { ...keep('disclosure-filings'), title: 'Disclosure filings', subtitle: 'Continuing disclosure: annual reports and event notices, with their due dates.', from: ['STORY-013', 'STORY-018'] },
  'bond-issues': { ...keep('bond-issues'), title: 'Bond issues', subtitle: 'Each series under a debt, with its par amount and rate.', filter: undefined, from: ['STORY-013'] },
  payments: { ...keep('payments'), title: 'Payments', subtitle: 'Payments made against debt-service lines.', filter: undefined, from: ['STORY-001', 'STORY-014'] },
  'disclosure-reminders': { ...keep('disclosure-reminders'), title: 'Disclosure reminders', subtitle: 'Reminders the system sends before a filing is due.', filter: 'sent', from: ['STORY-018'] },
  'accounting-schedule-entries': { ...keep('accounting-schedule-entries'), title: 'GASB accounting', subtitle: 'Debt accounting lines generated each period for GASB reporting.', filter: 'accounting_line', from: ['STORY-015'] },
  forecasts: { ...keep('forecasts'), title: 'Forecasts', subtitle: 'Debt-service forecasts, AI-assisted or not; each counts once a person has reviewed it.', filter: 'ai_assisted', from: ['STORY-002', 'STORY-009', 'STORY-011'] },
  'risk-assessments': { ...keep('risk-assessments'), title: 'Risk reviews', subtitle: 'AI-assisted risk ratings and the person who reviewed each one.', from: ['STORY-002', 'STORY-007'] },
  'proposal-scores': { ...keep('proposal-scores'), title: 'Proposal scoring', subtitle: 'Weighted scores for vendor submissions, criterion by criterion.', filter: 'submission_name', from: ['STORY-008'] },
  reports: { ...keep('reports'), title: 'Reports', subtitle: 'Portfolio, GASB, disclosure and audit-preparation reports.', from: ['STORY-003', 'STORY-005', 'STORY-014'] },
  'training-records': { ...keep('training-records'), title: 'Training', subtitle: 'Role-specific training for TxDOT staff and vendor staff.', filter: undefined, from: ['STORY-012'] },
  'documentation-items': { ...keep('documentation-items'), title: 'Documentation', subtitle: 'User guides, the architecture summary and release notes, each with its version.', from: ['STORY-016', 'STORY-017'] },
  persons: { ...keep('persons'), title: 'People', subtitle: 'Everyone with access. All sign in through TxDOT identity management; no password is stored here.', from: ['STORY-006'] },
  'system-integrations': { ...keep('system-integrations'), title: 'Connections', subtitle: 'Links to TxDOT systems. Every exchange runs over a secure channel or not at all.', from: ['STORY-004', 'STORY-006'] },
  activity: { ...keep('activity'), title: 'Activity log', subtitle: 'Every change and every view of a debt record, signed by the person who made it. Never edited.', link: undefined, from: ['STORY-007', 'STORY-014'] },
  'who-does-what': { ...keep('who-does-what'), subtitle: 'No AI agents are scoped in the plan yet, so this shows who owns which decisions. The jobs in the timeline are system jobs, and every AI-assisted result waits for a person.' },
  rules: keep('rules'),
};
for (const s of Object.values(screens)) for (const k of Object.keys(s)) if (s[k] === undefined) delete s[k];

const nav = [
  { group: 'Debt book', items: [
    { screen: 'case', label: 'Case file', icon: 'doc' },
    { screen: 'today', label: 'This morning', icon: 'home' },
    { screen: 'approvals', label: 'Reviews', icon: 'check', badge: { entity: 'risk_assessment', where: { review_status: 'awaiting review' }, tone: 'attention' } },
    { screen: 'debt-obligations', label: 'Debts', icon: 'grid' },
    { screen: 'payment-schedules', label: 'Debt-service calendar', icon: 'calendar' },
    { screen: 'disclosure-filings', label: 'Disclosures', icon: 'calendar', badge: { entity: 'disclosure_filing', where: { status: 'overdue' }, tone: 'attention', suffix: 'overdue' } },
  ] },
  { group: 'Analysis and reporting', items: [
    { screen: 'forecasts', label: 'Forecasts', icon: 'flow' },
    { screen: 'risk-assessments', label: 'Risk reviews', icon: 'shield' },
    { screen: 'reports', label: 'Reports', icon: 'doc' },
    { screen: 'accounting-schedule-entries', label: 'GASB accounting', icon: 'list' },
    { screen: 'bond-issues', label: 'Bond issues', icon: 'grid' },
    { screen: 'proposal-scores', label: 'Proposal scoring', icon: 'check' },
  ] },
  { group: 'Records', items: [
    { screen: 'activity', label: 'Activity log', icon: 'list' },
    { screen: 'persons', label: 'People', icon: 'people' },
    { screen: 'system-integrations', label: 'Connections', icon: 'flow' },
    { screen: 'training-records', label: 'Training', icon: 'people' },
    { screen: 'documentation-items', label: 'Documentation', icon: 'doc' },
  ] },
  { group: 'How this works', items: [
    { screen: 'who-does-what', label: 'Who does what', icon: 'flow' },
    { screen: 'rules', label: 'Rules', icon: 'shield' },
  ] },
];

// ---- one row per plan story: where it shows, or why nothing does ----
const plan = JSON.parse(fs.readFileSync(path.join(root, '.colaberry', 'plan.json'), 'utf8'));
const shownOn = {
  'STORY-001': 'debt-obligations', 'STORY-002': 'risk-assessments', 'STORY-003': 'reports', 'STORY-004': 'system-integrations',
  'STORY-005': 'reports', 'STORY-006': 'system-integrations', 'STORY-007': 'activity', 'STORY-008': 'proposal-scores',
  'STORY-009': 'forecasts', 'STORY-010': 'case', 'STORY-011': 'forecasts', 'STORY-012': 'training-records',
  'STORY-013': 'bond-issues', 'STORY-014': 'activity', 'STORY-015': 'accounting-schedule-entries', 'STORY-016': 'documentation-items',
  'STORY-017': 'documentation-items', 'STORY-018': 'disclosure-filings', 'STORY-019': 'case',
};
const coverage = plan.stories.map((s) => {
  const screen = shownOn[s.id];
  if (!screen || !screens[screen]) throw new Error(`coverage: ${s.id} has no screen`);
  return { story: s.id, title: s.title, screen, label: screens[screen].title };
});

const spec = {
  ...floor,
  events,
  source: { ...floor.source, refined: true },
  app: {
    ...floor.app,
    name: 'TxDOT Debt Book',
    accent: '#1f4e79',
    persona: { name: 'Elena Ruiz', role: 'Debt manager' },
    clock: 'Wednesday, December 9, 2026 · 10:40 AM',
    command_center_href: '../index.html',
    operating_model: JSON.parse(fs.readFileSync(path.join(root, 'command-center', 'operating-model.json'), 'utf8')),
  },
  nav,
  screens,
  entities: E,
  guardrails: [
    { id: 'REQ-004', statement: floor.guardrails.find((g) => g.id === 'REQ-004').statement,
      shown_as: 'Activity log, Dec 9 at 9:58 AM: a deactivated vendor account asked for the Dec 15 note payment line and was refused. Nothing was shown, and the refusal is on the record.' },
    { id: 'REQ-017', statement: floor.guardrails.find((g) => g.id === 'REQ-017').statement,
      shown_as: 'Connections: every TxDOT link sends over a secure channel, and when the cash-management feed failed on Dec 9 the job stopped rather than use an unsecured one. People: everyone signs in through TxDOT identity management.' },
  ],
  coverage,
};
fs.writeFileSync(specPath, JSON.stringify(spec, null, 2) + '\n');
console.log(`refined: ${Object.keys(screens).length} screens, ${Object.values(E).reduce((n, e) => n + e.rows.length, 0)} rows, ${events.length} events, ${coverage.length} coverage rows`);
