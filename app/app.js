// DebtBook workspace — the r0 screens and the Release 2 screens over the domain core in app/core, plus the audit log.
// Sample data from demo/demo-spec.json, kept in this browser's localStorage. Working in the demo, not in production.

import {
  createLocalStore, createContext, seedFromDemoSpec, SYSTEM_ACTORS, auditLog,
  listDebts, createDebt, updatePaymentSchedule, DEBT_TYPES, DEBT_STATUSES, RATE_TYPES, LINE_STATUSES,
  runAnalysis, METHOD,
  generateReport, NO_DATA,
  createSimulatedTxdotEndpoint, createTxdotAdapter, syncDebts, ENDPOINT_LABEL, ENDPOINT_MODES,
  issueBond, processDuePayments, recordPayment, FREQUENCIES,
  localDay, formatMoney, round2,
  ValidationError, AccessDeniedError, StoreUnavailableError, DebtBookError,
  // Release 2
  requestDataAccess, clearLockout, securityEvents, createSecureChannel, tamper, secureTransmit, createSecureReceiver,
  DATA_POLICY, CIPHER,
  generateComplianceReport, verifyComplianceDigest, addDays,
  applyAdvancedAnalytics,
  runForecast, reviewForecast, FORECAST_METHOD, FORECAST_ADVISORY, generateForecastAnalysis,
  enterObligation, reviseObligation, registerBaseline, verifySystemOfRecord,
  runDisclosureReminders, recordDisclosureEvent, disclosureHistory, reminderStage, MAX_ATTEMPTS,
  generateAccountingSchedules, generateGasbReport, GASB_SCOPE, CLASSES,
  updateDebtRecord, checkRecordAccuracy, prepareAuditPack,
  scheduleSession, cancelSession, conductSession, submitKnowledgeCheck, sessionOutcome, requestGuide, COURSES, courseQuestions, PASS_MARK,
  docsBaseline, documentationStatus, openDocument, reportOutdated, updateDocument, FEEDBACK_TARGET_DAYS,
  applyUpdate, availableUpdates, systemVersion, requestSupport, respondToTicket, checkSupportSla, resolveTicket, SUPPORT_TIERS,
  recordIssuance, scheduleRepayment, advanceStage, getLifecycle, lifecycleBoard, canDo, LIFECYCLE_STAGES,
  evaluateSubmission, rankSolicitation, resolveTie, SCORING_CRITERIA, SAMPLE_SUBMISSIONS, SAMPLE_SOLICITATION, SCORING_METHOD, SCORING_ADVISORY,
} from './core/index.mjs';

// ---------- tiny DOM helper ----------
function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'value') el.value = v;
    else if (k === 'checked') el.checked = Boolean(v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const kid of kids.flat(Infinity)) if (kid != null && kid !== false) el.append(kid instanceof Node ? kid : String(kid));
  return el;
}

const money = (n) => (n == null ? '—' : formatMoney(n));
/** Large amounts for KPI tiles: "$1,794.08M"; the exact figure goes in the tile's note. */
const moneyM = (n) => (n == null ? '—' : `$${(n / 1e6).toLocaleString('en-US', { maximumFractionDigits: 2 })}M`);
const when = (iso) => (iso ? new Date(iso).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }) : '—');
const day = (d) => (d ? new Date(`${d}T12:00:00`).toLocaleDateString('en-US', { dateStyle: 'medium' }) : '—');
const badge = (text, tone = text) => h('span', { class: `badge badge--${String(tone).replace(/\s+/g, '-')}` }, text);
const table = (caption, head, rows, { numeric = [] } = {}) =>
  h('div', { class: 'table-wrap' },
    h('table', {},
      h('caption', {}, caption),
      h('thead', {}, h('tr', {}, head.map((t, i) => h('th', { scope: 'col', class: numeric.includes(i) ? 'num' : null }, t)))),
      h('tbody', {}, rows)));
const td = (v, cls) => h('td', { class: cls }, v);

// ---------- state ----------
const store = createLocalStore(window.localStorage);
const ctx = createContext({ store });
const LEDGER_KEY = 'debtbook.r0.txdot-sim-ledger';
const ledger = new Map(JSON.parse(localStorage.getItem(LEDGER_KEY) ?? '[]'));
const saveLedger = () => localStorage.setItem(LEDGER_KEY, JSON.stringify([...ledger]));
// STORY-006: one AES-GCM-256 channel per page load (random key, never stored). The simulated ledger shares it and
// refuses plaintext, so every TxDOT transmission from this page is encrypted.
let channel = null;
let channelError = null;
try {
  channel = await createSecureChannel({ name: 'TxDOT ledger link' });
} catch (err) {
  channelError = err.message;
  console.warn(`Secure channel not available: ${err.message}`);
}
const endpoint = createSimulatedTxdotEndpoint({ ledger, channel, requireEncryption: Boolean(channel) });

const today = localDay(new Date());
const SCREENS = [
  { id: 'debts', label: 'Debt Management Dashboard', story: 'STORY-001' },
  { id: 'platform', label: 'Debt management platform', story: 'STORY-019' },
  { id: 'records', label: 'Debt records management', story: 'STORY-014' },
  { id: 'accounting', label: 'Accounting dashboard', story: 'STORY-015' },
  { id: 'disclosures', label: 'Disclosure tracking', story: 'STORY-018' },
  { id: 'analytics', label: 'AI Analytics Dashboard', story: 'STORY-002' },
  { id: 'reports', label: 'Reporting Dashboard', story: 'STORY-003' },
  { id: 'advanced', label: 'Advanced Reporting Dashboard', story: 'STORY-005' },
  { id: 'integration', label: 'TxDOT integration job', story: 'STORY-004' },
  { id: 'bonds', label: 'Bond management dashboard', story: 'STORY-013' },
  { id: 'lifecycle', label: 'Debt Lifecycle Dashboard', story: 'STORY-010' },
  { id: 'forecasting', label: 'Forecasting Dashboard', story: 'STORY-009 / STORY-011' },
  { id: 'scoring', label: 'Scoring Dashboard', story: 'STORY-008' },
  { id: 'security', label: 'Security events', story: 'STORY-006' },
  { id: 'compliance', label: 'Compliance Dashboard', story: 'STORY-007' },
  { id: 'support', label: 'Support and maintenance', story: 'STORY-016' },
  { id: 'docs', label: 'Documentation portal', story: 'STORY-017' },
  { id: 'training', label: 'Training Portal', story: 'STORY-012' },
  { id: 'audit', label: 'Audit log', story: 'trust' },
];
const fresh = () => ({
  actor: 'p101',
  flash: {},
  invalid: {},
  forms: {
    debt: { name: '', debtType: 'bond', originalAmount: '', outstandingBalance: '', issueDate: '', maturityDate: '', interestRate: '', rateType: 'fixed', coverageRatio: '', status: 'active', owner: 'p101' },
    bond: { seriesName: '', name: '', parAmount: '', interestRate: '', issueDate: today, finalMaturity: '', frequency: 'semiannual', coverageRatio: '' },
  },
  simulateDbDown: false,
  schedule: null,
  analysisAsOf: today,
  lastAnalysis: null,
  reportScope: '',
  reportAsOf: today,
  lastReport: null,
  endpointMode: 'ok',
  timeoutMs: '1500',
  maxRetries: '2',
  syncing: false,
  lastSync: null,
  bondSelected: null,
  dueAsOf: today,
  lastDue: null,
  auditType: '',
  auditOutcome: '',
  secCollection: 'debts',
  secId: 'do104',
  secResult: null,
  secWire: null,
  compStart: addDays(today, -30),
  compEnd: today,
  lastCompliance: null,
  advScope: '',
  advAsOf: today,
  lastAdvanced: null,
  scoreForm: { name: '', responses: Object.fromEntries(SCORING_CRITERIA.map((c) => [c.id, ''])) },
  scoreSelected: null,
  fcAsOf: today,
  fcYears: '5',
  lastForecastRun: null,
  faAsOf: today,
  faYears: '10',
  faShock: '100',
  lastAnalysis2: null,
  tieFirst: {},
  tieWhy: {},
  digestCheck: null,
  lcSelected: 'do106',
  lcIssue: { interestRate: '', frequency: 'semiannual', parAmount: '', issueDate: '', maturityDate: '' },
  lcNew: { name: '', debtType: 'bond', parAmount: '', interestRate: '', issueDate: '', maturityDate: '', frequency: 'semiannual', owner: 'p101' },
  lcRepay: { dueDate: '', principalDue: '', interestDue: '' },
  lcStage: { to: '', reason: '' },
  lcDenied: null,
  trForm: { courseId: 'crs-debt', date: addDays(today, 5), participants: [] },
  trCancel: {},
  trAttend: {},
  trAnswers: {},
  trGuideRole: '',
  trGuide: null,
  recEdit: null,
  apStart: addDays(today, -30),
  apEnd: today,
  lastPack: null,
  acAsOf: today,
  acDebt: null,
  dsAsOf: today,
  pfForm: { name: '', debtType: 'bond', originalAmount: '', outstandingBalance: '', issueDate: '', maturityDate: '', interestRate: '', rateType: 'fixed', coverageRatio: '', status: 'active', owner: 'p101' },
  pfVerify: null,
  pfSel: null,
  dsSel: 'df103',
  dsEvent: { kind: 'started', filedOn: today, reference: '', note: '' },
  spApproval: '',
  spFault: '',
  spReq: { summary: '', detail: '', priority: 'P3' },
  spTicket: '',
  spMsg: '',
  spAhead: '0',
  dcKey: null,
  dcStatus: null,
  dcSel: null,
  dcReport: { feature: '', note: '' },
  dcEdit: { feature: '', text: '', summary: '', resolves: [] },
});
let state = fresh();

async function seed() {
  const res = await fetch('../demo/demo-spec.json');
  if (!res.ok) throw new Error(`demo/demo-spec.json answered HTTP ${res.status}`);
  store.reset(seedFromDemoSpec(await res.json()));
  ledger.clear();
  saveLedger();
}

// ---------- actions: every core error becomes a message on the screen, never a silent failure ----------
function flash(screen, tone, text, list = null) {
  state.flash[screen] = { tone, text, list };
}
async function act(screen, fn, formId = null) {
  state.flash[screen] = null;
  if (formId) state.invalid[formId] = new Set();
  try {
    await fn();
  } catch (err) {
    if (err instanceof ValidationError) {
      flash(screen, 'bad', err.message.split(':')[0] + '. Fix these and try again:', err.errors.map((e) => e.message));
      if (formId) state.invalid[formId] = new Set(err.errors.map((e) => e.field));
    } else if (err instanceof AccessDeniedError) {
      flash(screen, 'bad', `${err.message} The refusal is in the audit log.`);
    } else if (err instanceof StoreUnavailableError) {
      flash(screen, 'bad', err.message);
    } else if (err instanceof DebtBookError) {
      // Every other domain error (not found, integrity failure, encryption failure, …) carries a sentence a person can act on.
      flash(screen, 'bad', `${err.message}${err.code === 'integrity-failure' || err.code === 'encryption-failure' ? ' Logged as a security event.' : ''}`);
    } else {
      flash(screen, 'bad', `Something went wrong: ${err.message}`);
      console.error(err);
    }
  }
  render();
  document.getElementById(`flash-${screen}`)?.focus();
}
const flashBox = (screen) => {
  const f = state.flash[screen];
  return h('div', { id: `flash-${screen}`, tabindex: '-1', role: f?.tone === 'bad' ? 'alert' : 'status', class: f ? `msg msg--${f.tone}` : 'msg' },
    f ? [h('strong', {}, f.text), f.list ? h('ul', {}, f.list.map((x) => h('li', {}, x))) : null] : null);
};

// ---------- form fields bound to state.forms ----------
function field(formId, name, label, { type = 'text', options = null, hint = null, inputmode = null } = {}) {
  const id = `${formId}-${name}`;
  const invalid = state.invalid[formId]?.has(name) ? 'true' : null;
  const onInput = (e) => {
    state.forms[formId][name] = e.target.value;
  };
  const control = options
    ? h('select', { id, name, 'aria-invalid': invalid, onChange: onInput }, options.map(([v, t]) => h('option', { value: v, selected: state.forms[formId][name] === v ? true : null }, t)))
    : h('input', { id, name, type, inputmode, value: state.forms[formId][name], 'aria-invalid': invalid, 'aria-describedby': hint ? `${id}-hint` : null, onInput });
  return h('div', { class: 'field' }, h('label', { for: id }, label), control, hint ? h('span', { class: 'hint', id: `${id}-hint` }, hint) : null);
}

const people = () => store.read('people');
const personName = (id) => people().find((p) => p.id === id)?.display_name ?? SYSTEM_ACTORS.find((a) => a.id === id)?.display_name ?? id;

// ---------- STORY-001: Debt Management Dashboard ----------
function openSchedule(debt) {
  state.schedule = { debtId: debt.id, lines: debt.schedule.map((l) => ({ ...l })) };
}
function debtsScreen() {
  const debts = listDebts(ctx);
  const outstanding = round2(debts.reduce((t, d) => t + d.outstandingBalance, 0));
  const selected = state.schedule ? debts.find((d) => d.id === state.schedule.debtId) : null;
  const createForm = h('form', {
    'aria-labelledby': 'create-debt-h',
    onSubmit: (e) => {
      e.preventDefault();
      act('debts', () => {
        if (state.simulateDbDown) store.setAvailable(false);
        try {
          const d = createDebt(ctx, state.actor, state.forms.debt);
          flash('debts', 'ok', `Saved ${d.name} as ${d.id}. The change is in the audit log.`);
          state.forms.debt = fresh().forms.debt;
          openSchedule(d);
        } finally {
          store.setAvailable(true);
        }
      }, 'debt');
    },
  },
  h('h2', { id: 'create-debt-h' }, 'Create debt record'),
  h('div', { class: 'fields' },
    field('debt', 'name', 'Debt name'),
    field('debt', 'debtType', 'Debt type', { options: DEBT_TYPES.map((t) => [t, t]) }),
    field('debt', 'originalAmount', 'Original amount (USD)', { inputmode: 'decimal' }),
    field('debt', 'outstandingBalance', 'Outstanding balance (USD)', { inputmode: 'decimal' }),
    field('debt', 'issueDate', 'Issue date', { type: 'date' }),
    field('debt', 'maturityDate', 'Maturity date', { type: 'date' }),
    field('debt', 'interestRate', 'Interest rate (%)', { inputmode: 'decimal' }),
    field('debt', 'rateType', 'Rate type', { options: RATE_TYPES.map((t) => [t, t]) }),
    field('debt', 'coverageRatio', 'Coverage ratio (x)', { inputmode: 'decimal', hint: 'Pledged revenue ÷ annual debt service' }),
    field('debt', 'status', 'Status', { options: DEBT_STATUSES.map((t) => [t, t]) }),
    field('debt', 'owner', 'Owner', { options: people().filter((p) => p.role === 'debt manager').map((p) => [p.id, p.display_name]) })),
  h('div', { class: 'actions' },
    h('button', { type: 'submit' }, 'Save debt record'),
    h('label', { class: 'check' }, h('input', { type: 'checkbox', id: 'sim-db', checked: state.simulateDbDown, onChange: (e) => { state.simulateDbDown = e.target.checked; } }), 'Simulate a database connection failure on save')));

  const list = table('Debt records', ['Debt', 'Type', 'Outstanding', 'Maturity', 'Status', ''],
    debts.map((d) => h('tr', { 'aria-selected': selected?.id === d.id ? 'true' : null },
      td(h('span', {}, d.name, h('br'), h('span', { class: 'muted small' }, d.id))), td(d.debtType), td(money(d.outstandingBalance), 'num'), td(day(d.maturityDate)), td(badge(d.status, 'info')),
      td(h('button', { type: 'button', class: 'link', 'aria-label': `Payment schedule for ${d.name}`, onClick: () => { openSchedule(d); render(); document.getElementById('schedule-h')?.focus(); } }, 'Payment schedule')))),
    { numeric: [2] });

  return h('div', {},
    h('h1', {}, 'Debt Management Dashboard'),
    h('p', { class: 'lede' }, 'Create debt records and keep their payment schedules current. Invalid data is refused with the reason; every change is written to the audit log with who, when, and the before and after.'),
    h('div', { class: 'kpis' },
      kpi('Debt records', String(debts.length), `${debts.filter((d) => d.status === 'active').length} active`),
      kpi('Outstanding', money(outstanding), 'All records'),
      kpi('Acting as', personName(state.actor), 'Change it in the header')),
    flashBox('debts'),
    h('div', { class: 'grid grid--wide-left' }, h('section', { class: 'panel' }, list), h('section', { class: 'panel' }, createForm)),
    selected ? scheduleEditor(selected) : null);
}

function scheduleEditor(debt) {
  const lines = state.schedule.lines;
  const set = (i, k) => (e) => { lines[i][k] = e.target.value; };
  const rows = lines.map((l, i) => h('tr', {},
    td(h('input', { type: 'date', value: l.dueDate ?? '', 'aria-label': `Line ${i + 1} due date`, onInput: set(i, 'dueDate') })),
    td(h('input', { inputmode: 'decimal', value: l.principalDue ?? '', 'aria-label': `Line ${i + 1} principal`, onInput: set(i, 'principalDue') })),
    td(h('input', { inputmode: 'decimal', value: l.interestDue ?? '', 'aria-label': `Line ${i + 1} interest`, onInput: set(i, 'interestDue') })),
    td(h('select', { 'aria-label': `Line ${i + 1} status`, onChange: set(i, 'status') }, LINE_STATUSES.map((s) => h('option', { value: s, selected: l.status === s ? true : null }, s)))),
    td(h('button', { type: 'button', class: 'secondary', 'aria-label': `Remove line ${i + 1}`, onClick: () => { lines.splice(i, 1); render(); } }, 'Remove'))));
  const history = auditLog(ctx, { recordId: debt.id }).slice(0, 5);
  return h('section', { class: 'panel', 'aria-labelledby': 'schedule-h' },
    h('h2', { id: 'schedule-h', tabindex: '-1' }, `Payment schedule — ${debt.name}`),
    h('p', { class: 'muted small' }, `Term ${day(debt.issueDate)} to ${day(debt.maturityDate)} · version ${debt.version} · ${debt.schedule.length} saved line(s)`),
    table('Schedule lines (edit, then save)', ['Due date', 'Principal (USD)', 'Interest (USD)', 'Status', ''], rows),
    h('div', { class: 'actions' },
      h('button', { type: 'button', class: 'secondary', onClick: () => { lines.push({ dueDate: '', principalDue: '', interestDue: '', status: 'upcoming' }); render(); } }, 'Add line'),
      h('button', { type: 'button', onClick: () => act('debts', () => {
        const saved = updatePaymentSchedule(ctx, state.actor, debt.id, lines);
        openSchedule(saved);
        flash('debts', 'ok', `Payment schedule for ${saved.name} saved: ${saved.schedule.length} line(s), version ${saved.version}. Before and after are in the audit log.`);
      }) }, 'Save payment schedule')),
    h('h3', { class: 'small', style: null }, 'Latest audit entries for this record'),
    history.length ? h('ul', { class: 'small' }, history.map((e) => h('li', {}, `${when(e.at)} · ${e.actorName} · `, badge(e.outcome), ` ${e.summary}`))) : h('p', { class: 'muted small' }, 'No entries yet.'));
}

function kpi(label, value, note) {
  return h('div', { class: 'kpi' }, h('div', { class: 'kpi__label' }, label), h('div', { class: 'kpi__value' }, value), note ? h('div', { class: 'kpi__note' }, note) : null);
}

// ---------- STORY-002: AI Analytics Dashboard ----------
function analyticsScreen() {
  const all = store.read('assessments');
  const lastRunId = state.lastAnalysis ?? all.at(-1)?.runId ?? null;
  const results = all.filter((a) => a.runId === lastRunId);
  const runs = auditLog(ctx).filter((e) => e.action === 'analyze').slice(0, 8);
  const card = (r) => h('article', { class: `card card--${r.status === 'assessed' ? r.riskLevel : r.status}` },
    h('h3', {}, h('span', {}, r.debtName), r.status === 'assessed' ? badge(`${r.riskLevel} risk`, r.riskLevel) : badge(r.status === 'incomplete' ? 'missing data' : r.status, r.status)),
    r.status === 'assessed'
      ? [h('p', { class: 'small' }, `Score ${r.score} of 10 · `, badge(r.reviewStatus, 'info')),
        h('ul', {}, r.factors.map((f) => h('li', {}, `${f.label}: ${f.reason} (+${f.points})`))),
        h('p', { class: 'advisory' }, r.advisory)]
      : h('p', { class: 'small', role: r.status === 'incomplete' ? 'alert' : null }, r.message));
  return h('div', {},
    h('h1', {}, 'AI Analytics Dashboard'),
    h('p', { class: 'lede' }, 'Repayment-risk assessment over the historical debt data. This release uses a transparent rules-based stand-in for the AI model — no external AI service is called — and every rating is advisory: a risk reviewer decides.'),
    h('section', { class: 'panel' },
      h('form', { onSubmit: (e) => { e.preventDefault(); act('analytics', () => { const run = runAnalysis(ctx, state.actor, { asOf: state.analysisAsOf }); state.lastAnalysis = run.runId; const alerts = run.results.filter((r) => r.status === 'incomplete'); flash('analytics', alerts.length ? 'warn' : 'ok', `Analysis run by ${personName(state.actor)} at ${when(run.at)}: ${run.results.filter((r) => r.status === 'assessed').length} debts rated.${alerts.length ? ` ${alerts.length} debt(s) need missing information:` : ''}`, alerts.length ? alerts.map((a) => a.message) : null); }); } },
        h('div', { class: 'fields' },
          h('div', { class: 'field' }, h('label', { for: 'an-asof' }, 'As of'), h('input', { id: 'an-asof', type: 'date', value: state.analysisAsOf, onInput: (e) => { state.analysisAsOf = e.target.value; } }))),
        h('div', { class: 'actions' }, h('button', { type: 'submit' }, 'Run risk analysis'), h('span', { class: 'muted small' }, `Method: ${METHOD}`)))),
    flashBox('analytics'),
    h('section', { class: 'panel' },
      h('h2', {}, lastRunId ? `Results of the latest run (${when(results[0]?.runAt)}, by ${personName(results[0]?.runBy)})` : 'No analysis has been run yet'),
      results.length ? h('div', { class: 'cards' }, results.map(card)) : h('p', { class: 'empty' }, 'Run the analysis to see risk assessments.')),
    h('section', { class: 'panel' },
      table('Analysis log (timestamp and user id of every result)', ['When', 'User id', 'Name', 'Outcome', 'Result'],
        runs.map((e) => h('tr', {}, td(when(e.at)), td(e.actorId), td(e.actorName), td(badge(e.outcome)), td(e.summary))))));
}

// ---------- STORY-003: Reporting Dashboard ----------
function reportsScreen() {
  const reports = store.read('reports');
  const r = reports.find((x) => x.id === state.lastReport) ?? reports.at(-1) ?? null;
  const m = r?.metrics;
  const body = !r
    ? h('p', { class: 'empty' }, 'Generate a report to see the key metrics.')
    : !m
      ? h('p', { class: 'empty', role: 'status' }, NO_DATA, h('br'), h('span', { class: 'small' }, r.message))
      : h('div', {},
        h('div', { class: 'kpis' },
          kpi('Total outstanding', money(m.totalOutstanding), `${m.debtCount} active debts`),
          kpi('Debt service, next 12 months', money(m.debtServiceNext12.total), `${money(m.debtServiceNext12.principal)} principal · ${money(m.debtServiceNext12.interest)} interest`),
          kpi('Original amount', money(m.totalOriginal), `${Math.round((m.totalOutstanding / m.totalOriginal) * 100)}% still outstanding`),
          kpi('Next maturity', day(m.upcomingMaturities[0]?.maturityDate), m.upcomingMaturities[0]?.name)),
        h('div', { class: 'grid' },
          h('div', {}, table('Outstanding by debt type', ['Type', 'Debts', 'Outstanding', 'Share'],
            m.byType.map((t) => h('tr', {}, td(t.debtType), td(String(t.count), 'num'), td(money(t.outstanding), 'num'),
              h('td', {}, h('div', { class: 'bar', role: 'img', 'aria-label': `${t.share}% of outstanding` }, h('span', { 'data-w': t.share })), `${t.share}%`))),
            { numeric: [1, 2] })),
          h('div', {}, table('Upcoming maturities', ['Debt', 'Matures', 'Outstanding'],
            m.upcomingMaturities.map((u) => h('tr', {}, td(u.name), td(day(u.maturityDate)), td(money(u.outstanding), 'num'))), { numeric: [2] }))),
        h('div', { class: 'panel' }, table('Debt service due in the next 12 months', ['Due', 'Debt', 'Principal', 'Interest'],
          m.debtServiceNext12.lines.map((l) => h('tr', {}, td(day(l.dueDate)), td(l.debtName), td(money(l.principalDue), 'num'), td(money(l.interestDue), 'num'))), { numeric: [2, 3] })));
  return h('div', {},
    h('h1', {}, 'Reporting Dashboard'),
    h('p', { class: 'lede' }, 'Key debt metrics, generated on demand. A scope with no debts says so instead of showing zeros. Every generation is logged with the user who asked for it.'),
    h('section', { class: 'panel' },
      h('form', { onSubmit: (e) => { e.preventDefault(); act('reports', () => { const rep = generateReport(ctx, state.actor, { debtType: state.reportScope || null, asOf: state.reportAsOf }); state.lastReport = rep.id; flash('reports', rep.metrics ? 'ok' : 'warn', rep.metrics ? `Generated "${rep.title}" for ${rep.requestedBy.name} (${rep.requestedBy.role}).` : rep.message); }); } },
        h('div', { class: 'fields' },
          h('div', { class: 'field' }, h('label', { for: 'rp-scope' }, 'Scope'), h('select', { id: 'rp-scope', onChange: (e) => { state.reportScope = e.target.value; } }, [['', 'All debts'], ...DEBT_TYPES.map((t) => [t, `${t} debts only`])].map(([v, t]) => h('option', { value: v, selected: state.reportScope === v ? true : null }, t)))),
          h('div', { class: 'field' }, h('label', { for: 'rp-asof' }, 'As of'), h('input', { id: 'rp-asof', type: 'date', value: state.reportAsOf, onInput: (e) => { state.reportAsOf = e.target.value; } }))),
        h('div', { class: 'actions' }, h('button', { type: 'submit' }, 'Generate report')))),
    flashBox('reports'),
    h('section', { class: 'panel' }, h('h2', {}, r ? r.title : 'Report'), r ? h('p', { class: 'muted small' }, `Generated ${when(r.generatedAt)} for ${r.requestedBy.name} (${r.requestedBy.role}, ${r.requestedBy.id})`) : null, body),
    h('section', { class: 'panel' }, table('Report generation log', ['When', 'Requested by', 'Role', 'Scope', 'Result'],
      [...reports].reverse().slice(0, 8).map((x) => h('tr', {}, td(when(x.generatedAt)), td(`${x.requestedBy.name} (${x.requestedBy.id})`), td(x.requestedBy.role), td(x.scope), td(x.metrics ? badge('ok') : badge(NO_DATA, 'alert')))))));
}

// ---------- STORY-005: Advanced Reporting Dashboard ----------
const barRows = (rows, fmt = money) => {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return h('div', { class: 'bars' }, rows.map((r) => h('div', { class: 'bars__row' },
    h('span', { class: 'bars__label' }, r.label ?? r.key),
    h('div', { class: 'bar', role: 'img', 'aria-label': `${r.label ?? r.key}: ${fmt(r.value)}` }, h('span', { 'data-w': round2((r.value / max) * 100) })),
    h('span', { class: 'bars__value' }, fmt(r.value)))));
};
function advancedScreen() {
  const runs = store.read('analyticsRuns');
  const r = runs.find((x) => x.id === state.lastAdvanced) ?? runs.at(-1) ?? null;
  const usage = auditLog(ctx, { recordType: 'Advanced analytics' }).slice(0, 8);
  const sec = (id) => r?.sections.find((x) => x.id === id && x.status === 'ok');
  const body = !r ? h('p', { class: 'empty' }, 'Apply advanced analytics to see the insights.')
    : r.status === 'no-data' ? h('p', { class: 'empty', role: 'status' }, NO_DATA, h('br'), h('span', { class: 'small' }, r.message))
      : h('div', { class: 'stack' },
        h('div', { class: 'kpis' },
          kpi('Debts analysed', `${r.debtsAnalysed} of ${r.debtsInScope}`, r.excluded.length ? `${r.excluded.length} left out: inconsistent data` : 'All debts in scope'),
          kpi('Data completeness', r.completeness == null ? '—' : `${r.completeness}%`, `${r.gaps.length} gap(s) highlighted below`),
          kpi('Weighted rate', sec('cost') ? `${sec('cost').data.weightedRate}%` : '—', sec('cost') ? `over ${sec('cost').covered} debt(s)` : 'not computed'),
          kpi('Concentration (HHI)', sec('concentration') ? sec('concentration').data.hhi.toLocaleString('en-US') : '—', sec('concentration') ? `${sec('concentration').data.band}` : 'not computed')),
        h('section', { class: 'panel' }, h('h2', {}, 'Insights'),
          h('div', { class: 'cards' }, r.sections.map((x) => h('article', { class: `card ${x.status === 'failed' ? 'card--failed' : ''}` },
            h('h3', {}, h('span', {}, x.label), x.status === 'failed' ? badge('failed') : badge(`${x.covered} debt(s)`, 'info')),
            h('p', { class: 'small' }, x.insight))))),
        r.gaps.length || r.inconsistencies.length ? h('section', { class: 'panel panel--warn', role: 'region', 'aria-label': 'Data gaps' },
          h('h2', {}, `Data gaps and inconsistencies (${r.gaps.length + r.inconsistencies.length})`),
          table('Each row is a missing or contradictory input; fix it on the Debt Management Dashboard and apply again', ['Debt', 'Field', 'Kind', 'What is wrong'],
            [...r.inconsistencies.map((g) => ({ ...g, kind: 'inconsistent' })), ...r.gaps.map((g) => ({ ...g, kind: 'missing' }))].map((g) => h('tr', {}, td(h('span', {}, g.debtName, h('br'), h('span', { class: 'muted small' }, g.debtId))), td(g.field), td(badge(g.kind, g.kind === 'missing' ? 'alert' : 'high')), td(g.message))))) : null,
        h('div', { class: 'grid' },
          sec('concentration') ? h('section', { class: 'panel' }, h('h2', {}, 'Share of outstanding balance'), barRows(sec('concentration').data.shares.map((x) => ({ key: x.key, label: x.label, value: x.value })))) : null,
          sec('ladder') ? h('section', { class: 'panel' }, h('h2', {}, 'Maturity ladder'), barRows(sec('ladder').data.ladder)) : null),
        h('div', { class: 'grid' },
          sec('trend') ? h('section', { class: 'panel' }, h('h2', {}, 'Scheduled debt service by fiscal year'), barRows(sec('trend').data.byYear)) : null,
          sec('progress') ? h('section', { class: 'panel' }, h('h2', {}, 'Principal retired'), barRows(sec('progress').data.rows.map((x) => ({ ...x, value: x.retired })), (v) => `${v}%`)) : null));
  return h('div', {},
    h('h1', {}, 'Advanced Reporting Dashboard'),
    h('p', { class: 'lede' }, 'Advanced analytics over the debt book: composition, concentration, maturity ladder, cost, remaining life, repayment progress, fiscal-year debt-service trend and coverage, each with a plain-English insight. Plain arithmetic, no AI. Gaps and inconsistencies are highlighted per debt and field; every use is logged with what the user did.'),
    h('section', { class: 'panel' },
      h('form', { onSubmit: (e) => { e.preventDefault(); act('advanced', () => { const run = applyAdvancedAnalytics(ctx, state.actor, { debtType: state.advScope || null, asOf: state.advAsOf }); state.lastAdvanced = run.id; flash('advanced', run.status === 'ok' ? 'ok' : run.status === 'no-data' ? 'warn' : run.status === 'partial' ? 'bad' : 'warn', run.status === 'no-data' ? run.message : `Advanced analytics applied by ${run.by.name}: ${run.insights.length} insights over ${run.debtsAnalysed} debt(s).${run.gaps.length + run.inconsistencies.length ? ` ${run.gaps.length} data gap(s) and ${run.inconsistencies.length} inconsistency(ies) highlighted.` : ''}`); }); } },
        h('div', { class: 'fields' },
          h('div', { class: 'field' }, h('label', { for: 'adv-scope' }, 'Scope'), h('select', { id: 'adv-scope', onChange: (e) => { state.advScope = e.target.value; } }, [['', 'All debts'], ...DEBT_TYPES.map((t) => [t, `${t} debts only`])].map(([v, t]) => h('option', { value: v, selected: state.advScope === v ? true : null }, t)))),
          h('div', { class: 'field' }, h('label', { for: 'adv-asof' }, 'As of'), h('input', { id: 'adv-asof', type: 'date', value: state.advAsOf, onInput: (e) => { state.advAsOf = e.target.value; } }))),
        h('div', { class: 'actions' }, h('button', { type: 'submit' }, 'Apply advanced analytics')))),
    flashBox('advanced'),
    body,
    h('section', { class: 'panel' }, table('Analytics usage log (who did what, when)', ['When', 'User', 'Role', 'Outcome', 'What they did'],
      usage.map((e) => h('tr', {}, td(when(e.at)), td(`${e.actorName} (${e.actorId})`), td(e.actorRole ?? ''), td(badge(e.outcome)), td(e.summary))))));
}

// ---------- STORY-009 (and STORY-011): Forecasting Dashboard ----------
const FC_TONE = { projected: 'low', incomplete: 'incomplete', inconsistent: 'failed', failed: 'failed', 'not-applicable': 'not-applicable' };
function forecastCard(f) {
  const max = Math.max(1, ...(f.byYear ?? []).map((y) => y.total));
  return h('article', { class: `card card--${FC_TONE[f.status]}` },
    h('h3', {}, h('span', {}, f.debtName), badge(f.status === 'incomplete' ? 'data gap' : f.status, FC_TONE[f.status])),
    f.status !== 'projected' ? h('p', { class: 'small', role: f.status === 'incomplete' || f.status === 'inconsistent' ? 'alert' : null }, f.message)
      : [h('p', { class: 'small' }, `${money(f.horizonTotal)} over ${f.byYear.length} fiscal years · `, badge(f.reconciles ? 'reconciles to the cent' : 'does not reconcile', f.reconciles ? 'ok' : 'failed'), ' ', badge(f.reviewStatus, f.reviewStatus === 'accepted' ? 'ok' : f.reviewStatus === 'rejected' ? 'failed' : 'info')),
        h('div', { class: 'bars' }, f.byYear.map((y) => h('div', { class: 'bars__row' }, h('span', { class: 'bars__label' }, y.fiscalYear), h('div', { class: 'bar', role: 'img', 'aria-label': `${y.fiscalYear}: ${money(y.total)}` }, h('span', { 'data-w': round2((y.total / max) * 100) })), h('span', { class: 'bars__value' }, money(y.total))))),
        h('ul', { class: 'small' }, f.assumptions.map((a) => h('li', {}, a))),
        f.reviewStatus === 'held for review' ? h('div', { class: 'actions' },
          h('button', { type: 'button', class: 'secondary', 'aria-label': `Accept forecast for ${f.debtName}`, onClick: () => act('forecasting', () => { reviewForecast(ctx, state.actor, f.id, { decision: 'accepted' }); flash('forecasting', 'ok', `Forecast ${f.id} for ${f.debtName} accepted by ${personName(state.actor)}. Logged.`); }) }, 'Accept'),
          h('button', { type: 'button', class: 'secondary', 'aria-label': `Reject forecast for ${f.debtName}`, onClick: () => act('forecasting', () => { reviewForecast(ctx, state.actor, f.id, { decision: 'rejected' }); flash('forecasting', 'ok', `Forecast ${f.id} for ${f.debtName} rejected by ${personName(state.actor)}. Logged.`); }) }, 'Reject')) : null,
        h('p', { class: 'advisory' }, f.advisory)]);
}
const FA_TONE = { complete: 'ok', partial: 'medium', failed: 'failed', 'no-data': 'alert' };
function forecastAnalysisPanel() {
  const all = store.read('forecastAnalyses');
  const r = all.find((x) => x.id === state.lastAnalysis2) ?? all.at(-1) ?? null;
  const a = r?.analyses;
  return h('section', { class: 'panel', 'aria-labelledby': 'fa-h' },
    h('h2', { id: 'fa-h' }, 'Generate forecasts and analyses (portfolio)'),
    h('form', { onSubmit: (e) => { e.preventDefault(); act('forecast-analysis', () => {
      const out = generateForecastAnalysis(ctx, state.actor, { asOf: state.faAsOf, years: Number(state.faYears), rateShockBps: Number(state.faShock) });
      state.lastAnalysis2 = out.id;
      flash('forecast-analysis', out.flags.length ? 'warn' : 'ok', `"${out.title}" generated by ${out.generatedBy.name} (${out.generatedBy.id}).${out.flags.length ? ` ${out.flags.length} debt(s) flagged and left out of the totals; see below.` : ''}`);
    }, 'fa'); } },
      h('div', { class: 'fields' },
        h('div', { class: 'field' }, h('label', { for: 'fa-asof' }, 'Analysis as of'), h('input', { id: 'fa-asof', type: 'date', value: state.faAsOf, onInput: (e) => { state.faAsOf = e.target.value; } })),
        h('div', { class: 'field' }, h('label', { for: 'fa-years' }, 'Analysis horizon (fiscal years)'), h('input', { id: 'fa-years', type: 'number', min: '1', max: '30', value: state.faYears, onInput: (e) => { state.faYears = e.target.value; } })),
        h('div', { class: 'field' }, h('label', { for: 'fa-shock' }, 'Rate shock (basis points)'), h('input', { id: 'fa-shock', type: 'number', min: '0', max: '500', value: state.faShock, onInput: (e) => { state.faShock = e.target.value; } }))),
      h('div', { class: 'actions' }, h('button', { type: 'submit' }, 'Generate forecasts and analyses'))),
    flashBox('forecast-analysis'),
    !r ? h('p', { class: 'empty' }, 'Generate forecasts to see the portfolio analyses.') : h('div', { class: 'stack' },
      h('h3', {}, r.title, ' ', badge(r.status, FA_TONE[r.status])),
      h('p', { class: 'muted small' }, `Generated ${when(r.generatedAt)} by ${r.generatedBy.name} (${r.generatedBy.role}, ${r.generatedBy.id}) · ${r.coverage.projected} debt(s) projected · ${r.advisory}`),
      r.flags.length ? h('div', { class: 'msg msg--warn', role: 'alert' }, h('strong', {}, r.note), h('ul', {}, r.flags.map((f) => h('li', {}, `${f.debtName} (${f.debtId}) — ${f.kind}: ${f.message}`)))) : null,
      a ? [
        h('div', { class: 'kpis' },
          kpi('Debt service over horizon', moneyM(a.horizonTotal), `${money(a.horizonTotal)} over ${r.years} fiscal years; ${money(a.averageAnnual)} a year on average`),
          kpi('Peak year', `${a.peak.fiscalYear}`, `${money(a.peak.total)}; needs ${money(a.peak.requiredRevenue)} of pledged revenue at ${a.peak.coverageFloor}x`),
          kpi('Principal retired', `${a.principal.retired5Pct}% in 5 years`, `${a.principal.retiredHorizonPct}% within the horizon`),
          kpi('Weighted average life', `${a.weightedAverageLife} years`, 'Of the remaining principal'),
          kpi('Interest cost', moneyM(a.interest.horizon), `${money(a.interest.horizon)} over the horizon; ${money(a.interest.lifetime)} to final maturity`),
          kpi(`Variable rates +${a.rateSensitivity.bps}bp`, moneyM(a.rateSensitivity.extra), a.rateSensitivity.debts.length ? `${money(a.rateSensitivity.extra)} extra interest: ${a.rateSensitivity.debts.map((d) => d.debtName).join(', ')}` : 'no variable-rate debt')),
        h('div', { class: 'grid' },
          h('div', {}, h('h3', {}, 'Projected debt service by fiscal year'), barRows(a.byYear.map((y) => ({ key: y.fiscalYear, value: y.total })))),
          h('div', {}, table('By debt, over the horizon', ['Debt', 'Debt service', 'Share'], a.byDebt.map((d) => h('tr', {}, td(d.debtName), td(money(d.horizonTotal), 'num'), td(`${d.share}%`, 'num'))), { numeric: [1, 2] }))),
        table('Fiscal-year detail', ['Fiscal year', 'Principal', 'Interest', 'Total', 'By type'], a.byYear.map((y) => h('tr', {}, td(y.fiscalYear), td(money(y.principal), 'num'), td(money(y.interest), 'num'), td(money(y.total), 'num'), td(Object.entries(y.byType).map(([t, v]) => `${t} ${money(v)}`).join(' · ')))), { numeric: [1, 2, 3] })] : null),
    table('Forecast generation log (user details and timestamps)', ['When', 'User id', 'Name', 'Role', 'Result'],
      [...all].reverse().slice(0, 8).map((x) => h('tr', {}, td(when(x.generatedAt)), td(x.generatedBy.id), td(x.generatedBy.name), td(x.generatedBy.role), td(badge(x.status, FA_TONE[x.status]))))));
}
function forecastingScreen() {
  const all = store.read('forecasts');
  const runId = state.lastForecastRun ?? all.at(-1)?.runId ?? null;
  const results = all.filter((f) => f.runId === runId);
  const log = auditLog(ctx, { recordType: 'Forecast' }).slice(0, 12);
  return h('div', {},
    h('h1', {}, 'Forecasting Dashboard'),
    h('p', { class: 'lede' }, 'Debt-service forecasts from the historical debt data. This release uses a transparent, deterministic stand-in for the AI forecasting model — no external AI service is called: scheduled lines are kept exactly and unscheduled principal is amortized to maturity. Every projection reconciles to the outstanding balance, missing data raises an alert instead of a number, and every forecast is advisory until a second person reviews it.'),
    h('section', { class: 'panel' },
      h('h2', {}, 'Run forecasting (per debt)'),
      h('form', { onSubmit: (e) => { e.preventDefault(); act('forecasting', () => {
        const run = runForecast(ctx, state.actor, { asOf: state.fcAsOf, years: Number(state.fcYears) });
        state.lastForecastRun = run.runId;
        const gaps = run.results.filter((r) => r.status === 'incomplete' || r.status === 'inconsistent' || r.status === 'failed');
        flash('forecasting', gaps.length ? 'warn' : 'ok', `Forecasting run by ${run.by.name} at ${when(run.at)}: ${run.results.filter((r) => r.status === 'projected').length} debt(s) projected.${gaps.length ? ` ${gaps.length} alert(s):` : ''}`, gaps.length ? gaps.map((g) => g.message) : null);
      }, 'fc'); } },
        h('div', { class: 'fields' },
          h('div', { class: 'field' }, h('label', { for: 'fc-asof' }, 'Forecast as of'), h('input', { id: 'fc-asof', type: 'date', value: state.fcAsOf, onInput: (e) => { state.fcAsOf = e.target.value; } })),
          h('div', { class: 'field' }, h('label', { for: 'fc-years' }, 'Horizon (fiscal years)'), h('input', { id: 'fc-years', type: 'number', min: '1', max: '30', value: state.fcYears, onInput: (e) => { state.fcYears = e.target.value; } }))),
        h('div', { class: 'actions' }, h('button', { type: 'submit' }, 'Run forecasting'), h('span', { class: 'muted small' }, `Method: ${FORECAST_METHOD}`)))),
    flashBox('forecasting'),
    h('section', { class: 'panel' },
      h('h2', {}, runId ? `Forecasts from the latest run (${when(results[0]?.generatedAt)}, by ${results[0]?.generatedBy.name})` : 'No forecast has been run yet'),
      results.length ? h('div', { class: 'cards' }, results.map(forecastCard)) : h('p', { class: 'empty' }, 'Run forecasting to see projections.')),
    forecastAnalysisPanel(),
    h('section', { class: 'panel' }, table('Forecasting log (user actions and timestamps)', ['When', 'User', 'Action', 'Outcome', 'Result'],
      log.map((e) => h('tr', {}, td(when(e.at)), td(`${e.actorName} (${e.actorId})`), td(e.details?.userAction ?? e.action), td(badge(e.outcome)), td(e.summary))))));
}

// ---------- STORY-008: Scoring Dashboard ----------
function scoringScreen() {
  const ranking = rankSolicitation(ctx, SAMPLE_SOLICITATION);
  const sel = ranking.rows.find((r) => r.id === state.scoreSelected) ?? null;
  const log = auditLog(ctx, { recordType: 'Proposal score' }).slice(0, 10);
  const f = state.scoreForm;
  const form = h('form', { 'aria-labelledby': 'score-h', onSubmit: (e) => { e.preventDefault(); act('scoring', () => {
    const out = evaluateSubmission(ctx, state.actor, { solicitationId: SAMPLE_SOLICITATION, name: f.name, responses: f.responses });
    state.scoreSelected = out.score.id;
    const tie = out.ranking.unresolved.find((t) => t.scoreIds.includes(out.score.id));
    flash('scoring', tie ? 'warn' : 'ok', out.repeated ? `"${out.score.name}" was already scored (${out.score.id}): ${out.score.total} of 100. Nothing new was written.` : `"${out.score.name}" scored ${out.score.total} of 100 (advisory, awaiting an evaluator).${tie ? ` TIE: ${tie.names.join(' and ')} each scored ${tie.total}. No rank is given until a person resolves it below.` : ''}`);
  }, 'score'); } },
    h('h2', { id: 'score-h' }, 'Evaluate a submission'),
    h('p', { class: 'small muted' }, `Solicitation: ${SAMPLE_SOLICITATION}. Load a fictional sample or type your own.`),
    h('div', { class: 'actions' }, SAMPLE_SUBMISSIONS.map((x) => h('button', { type: 'button', class: 'secondary', onClick: () => { state.scoreForm = { name: x.name, responses: { ...x.responses } }; render(); } }, `Load ${x.name.replace(' (fictional)', '')}`))),
    h('div', { class: 'field' }, h('label', { for: 'score-name' }, 'Submission name'), h('input', { id: 'score-name', value: f.name, 'aria-invalid': state.invalid.score?.has('name') ? 'true' : null, onInput: (e) => { f.name = e.target.value; } })),
    SCORING_CRITERIA.map((c) => h('div', { class: 'field' },
      h('label', { for: `score-${c.id}` }, `${c.label} (weight ${c.weight})`),
      h('textarea', { id: `score-${c.id}`, rows: '2', 'aria-invalid': state.invalid.score?.has(`responses.${c.id}`) ? 'true' : null, onInput: (e) => { f.responses[c.id] = e.target.value; } }, f.responses[c.id]))),
    h('div', { class: 'actions' }, h('button', { type: 'submit' }, 'Evaluate submission')));
  const rows = ranking.rows.map((r) => h('tr', { class: r.tie && !r.tie.resolved ? 'row--tie' : null, 'aria-selected': sel?.id === r.id ? 'true' : null },
    td(r.rank == null ? badge('TIE', 'alert') : String(r.rank), 'num'),
    td(h('span', {}, r.name, h('br'), h('span', { class: 'muted small' }, r.id))),
    td(String(r.total), 'num'),
    td(r.tie ? (r.tie.resolved ? badge('tie resolved', 'ok') : badge('manual resolution required', 'alert')) : badge(r.reviewStatus, 'info')),
    td(h('button', { type: 'button', class: 'link', 'aria-label': `Details for ${r.name}`, onClick: () => { state.scoreSelected = r.id; render(); } }, 'Details'))));
  return h('div', {},
    h('h1', {}, 'Scoring Dashboard'),
    h('p', { class: 'lede' }, `Weighted scoring of submissions. This release uses a transparent rules-based stand-in for the AI model — no external AI service is called: each criterion has four evidence signals and the matched words are quoted back. ${SCORING_ADVISORY}`),
    flashBox('scoring'),
    h('div', { class: 'grid grid--wide-left' },
      h('div', { class: 'stack' },
        h('section', { class: 'panel' }, table(`Ranking — ${SAMPLE_SOLICITATION}`, ['Rank', 'Submission', 'Score', 'Status', ''], rows.length ? rows : [h('tr', {}, h('td', { colspan: '5' }, 'No submissions scored yet.'))], { numeric: [0, 2] })),
        ranking.unresolved.map((t) => h('section', { class: 'panel panel--warn', role: 'region', 'aria-label': `Tie at ${t.total}` },
          h('h2', {}, `Tie at ${t.total} points — manual resolution required`),
          h('p', { class: 'small' }, `${t.names.join(' and ')} scored the same. A person decides the order and records why; until then neither is ranked.`),
          h('form', { onSubmit: (e) => { e.preventDefault(); act('scoring', () => {
            const first = state.tieFirst[t.key] ?? t.scoreIds[0];
            const out = resolveTie(ctx, state.actor, SAMPLE_SOLICITATION, { order: [first, ...t.scoreIds.filter((id) => id !== first)], rationale: state.tieWhy[t.key] ?? '' });
            flash('scoring', 'ok', `Tie resolved by ${out.resolution.resolvedBy.name}: ${out.ranking.rows.filter((r) => t.scoreIds.includes(r.id)).map((r) => `${r.rank}. ${r.name}`).join(', ')}.`);
          }); } },
            h('div', { class: 'fields' },
              h('div', { class: 'field' }, h('label', { for: `tie-first-${t.key}` }, 'Rank first'), h('select', { id: `tie-first-${t.key}`, onChange: (e) => { state.tieFirst[t.key] = e.target.value; } }, t.scoreIds.map((id, i) => h('option', { value: id, selected: (state.tieFirst[t.key] ?? t.scoreIds[0]) === id ? true : null }, t.names[i])))),
              h('div', { class: 'field' }, h('label', { for: `tie-why-${t.key}` }, 'Rationale'), h('input', { id: `tie-why-${t.key}`, value: state.tieWhy[t.key] ?? '', onInput: (e) => { state.tieWhy[t.key] = e.target.value; } }))),
            h('div', { class: 'actions' }, h('button', { type: 'submit' }, 'Resolve tie'))))),
        sel ? h('section', { class: 'panel' },
          h('h2', {}, `${sel.name}: ${sel.total} of 100`),
          h('p', { class: 'small muted' }, `Evaluated ${when(sel.evaluatedAt)} by ${sel.evaluatedBy.name} (${sel.evaluatedBy.role}, ${sel.evaluatedBy.id}) · ${SCORING_METHOD}`),
          table('Points by criterion, with the evidence found', ['Criterion', 'Signals', 'Points', 'Evidence'],
            sel.criteria.map((c) => h('tr', {}, td(`${c.label} (${c.weight})`), td(`${c.matched} of ${c.of}`, 'num'), td(String(c.points), 'num'), td(c.evidence.length ? h('ul', { class: 'small' }, c.evidence.map((x) => h('li', {}, x))) : h('span', { class: 'muted' }, 'none found')))), { numeric: [1, 2] }),
          h('p', { class: 'advisory' }, sel.advisory)) : null),
      h('section', { class: 'panel' }, form)),
    h('section', { class: 'panel' }, table('Scoring activity log (user details and timestamps)', ['When', 'User', 'Role', 'Outcome', 'What happened'],
      log.map((e) => h('tr', {}, td(when(e.at)), td(`${e.actorName} (${e.actorId})`), td(e.actorRole ?? ''), td(badge(e.outcome)), td(e.summary))))));
}

// ---------- STORY-004: TxDOT integration job ----------
function integrationScreen() {
  const attempts = auditLog(ctx, { recordType: 'TxDOT integration' }).slice(0, 60);
  const s = state.lastSync;
  return h('div', {},
    h('h1', {}, 'TxDOT integration job'),
    h('p', { class: 'lede' }, 'Sends debt records to the TxDOT financial system. In this release the far end is a simulated endpoint inside this repo; switch it into each failure the story names. Every call has a timeout and capped retries, the job is idempotent, and every attempt is logged.'),
    h('section', { class: 'panel' },
      h('p', {}, badge('SIMULATED', 'sim'), ' ', h('strong', {}, ENDPOINT_LABEL), h('br'), h('span', { class: 'small' }, `Records in the simulated ledger: ${endpoint.count()}`)),
      h('form', { onSubmit: (e) => {
        e.preventDefault();
        state.syncing = true;
        render();
        act('integration', async () => {
          endpoint.setMode(state.endpointMode);
          const adapter = createTxdotAdapter({ endpoint, timeoutMs: Number(state.timeoutMs), maxRetries: Number(state.maxRetries), channel });
          try {
            const job = await syncDebts(ctx, state.actor, adapter);
            state.lastSync = job;
            const c = job.counts;
            flash('integration', c.failed ? 'bad' : 'ok', `Job finished: ${c.created} created, ${c.updated} updated, ${c.unchanged} unchanged, ${c.skipped} skipped, ${c.failed} failed.`, c.failed ? job.results.filter((r) => r.outcome === 'failed').map((r) => `${r.debtId}: ${r.message}`) : null);
          } finally {
            saveLedger();
            state.syncing = false;
          }
        });
      } },
      h('div', { class: 'fields' },
        h('div', { class: 'field' }, h('label', { for: 'int-mode' }, 'Simulated endpoint behaviour'),
          h('select', { id: 'int-mode', onChange: (e) => { state.endpointMode = e.target.value; } }, ENDPOINT_MODES.map((m) => h('option', { value: m, selected: state.endpointMode === m ? true : null }, { ok: 'Available', down: 'Endpoint down', timeout: 'Network timeout', auth: 'Authentication failure', mismatch: 'Data mismatch', 'bad-format': 'Unexpected data format' }[m])))),
        h('div', { class: 'field' }, h('label', { for: 'int-timeout' }, 'Timeout per call (ms)'), h('input', { id: 'int-timeout', type: 'number', min: '50', max: '10000', value: state.timeoutMs, onInput: (e) => { state.timeoutMs = e.target.value; } })),
        h('div', { class: 'field' }, h('label', { for: 'int-retries' }, 'Retries (cap 0–5)'), h('input', { id: 'int-retries', type: 'number', min: '0', max: '5', value: state.maxRetries, onInput: (e) => { state.maxRetries = e.target.value; } }))),
      h('div', { class: 'actions' }, h('button', { type: 'submit', disabled: state.syncing }, state.syncing ? 'Synchronizing…' : 'Run integration now')))),
    flashBox('integration'),
    s ? h('section', { class: 'panel' }, table(`Latest job ${s.jobId} (${when(s.startedAt)})`, ['Debt', 'Outcome', 'Attempts', 'Detail'],
      s.results.map((r) => h('tr', {}, td(r.debtId), td(badge(r.outcome)), td(String(r.attempts?.length ?? 0), 'num'), td(r.message ?? (r.attempts?.length ? `Accepted on attempt ${r.attempts.at(-1).n}` : '')))), { numeric: [2] })) : null,
    h('section', { class: 'panel' }, table('Integration attempt log (newest first)', ['When', 'Record', 'Outcome', 'Detail'],
      attempts.map((e) => h('tr', {}, td(when(e.at)), td(e.recordId), td(badge(e.outcome)), td(e.summary))))));
}

// ---------- STORY-013: Bond management dashboard ----------
function bondsScreen() {
  const bonds = store.read('bonds');
  const debts = listDebts(ctx);
  const sel = bonds.find((b) => b.id === state.bondSelected);
  const selDebt = sel ? debts.find((d) => d.id === sel.debtId) : null;
  const reports = store.read('financialReports').reverse();
  const reminders = store.read('reminders').reverse();
  const nextDue = (b) => debts.find((d) => d.id === b.debtId)?.schedule.find((l) => l.status === 'upcoming');
  const issueForm = h('form', { 'aria-labelledby': 'issue-h', onSubmit: (e) => { e.preventDefault(); act('bonds', () => { const { bond, debt } = issueBond(ctx, state.actor, state.forms.bond); state.bondSelected = bond.id; state.forms.bond = fresh().forms.bond; flash('bonds', 'ok', `Issuance ${bond.seriesName} saved (${bond.id}). ${debt.schedule.length} payments scheduled, first due ${day(debt.schedule[0].dueDate)}.`); }, 'bond'); } },
    h('h2', { id: 'issue-h' }, 'Enter a bond issuance'),
    h('div', { class: 'fields' },
      field('bond', 'seriesName', 'Series name'),
      field('bond', 'name', 'Debt name (optional)'),
      field('bond', 'parAmount', 'Par amount (USD)', { inputmode: 'decimal' }),
      field('bond', 'interestRate', 'Coupon rate (%)', { inputmode: 'decimal' }),
      field('bond', 'issueDate', 'Issue date', { type: 'date' }),
      field('bond', 'finalMaturity', 'Final maturity', { type: 'date' }),
      field('bond', 'frequency', 'Payments', { options: Object.keys(FREQUENCIES).map((f) => [f, f]) }),
      field('bond', 'coverageRatio', 'Coverage ratio (x)', { inputmode: 'decimal' })),
    h('div', { class: 'actions' }, h('button', { type: 'submit' }, 'Save issuance and schedule payments')));
  return h('div', {},
    h('h1', {}, 'Bond management dashboard'),
    h('p', { class: 'lede' }, 'Enter an issuance and the debt-service schedule is generated. When a scheduled payment falls due, the due-payment job produces the financial report entry and an EMMA continuing-disclosure reminder. Every issuance and payment activity is in the audit history.'),
    flashBox('bonds'),
    h('div', { class: 'grid grid--wide-left' },
      h('section', { class: 'panel' }, table('Bond issues', ['Series', 'Par', 'Rate', 'Final maturity', 'Next payment', ''],
        bonds.map((b) => { const n = nextDue(b); return h('tr', { 'aria-selected': sel?.id === b.id ? 'true' : null }, td(b.seriesName), td(money(b.parAmount), 'num'), td(b.interestRate == null ? '—' : `${b.interestRate}%`, 'num'), td(day(b.finalMaturity)), td(n ? `${day(n.dueDate)} · ${money(round2(n.principalDue + n.interestDue))}` : '—'), td(h('button', { type: 'button', class: 'link', 'aria-label': `Schedule for ${b.seriesName}`, onClick: () => { state.bondSelected = b.id; render(); document.getElementById('bond-sched-h')?.focus(); } }, 'Schedule'))); }),
        { numeric: [1, 2] })),
      h('section', { class: 'panel' }, issueForm)),
    selDebt ? h('section', { class: 'panel', 'aria-labelledby': 'bond-sched-h' },
      h('h2', { id: 'bond-sched-h', tabindex: '-1' }, `Debt-service schedule — ${sel.seriesName}`),
      selDebt.schedule.length
        ? table(`${selDebt.schedule.length} payments · outstanding ${money(selDebt.outstandingBalance)}`, ['Due', 'Principal', 'Interest', 'Total', 'Status', ''],
          selDebt.schedule.map((l) => h('tr', {}, td(day(l.dueDate)), td(money(l.principalDue), 'num'), td(money(l.interestDue), 'num'), td(money(round2(l.principalDue + l.interestDue)), 'num'), td(badge(l.status)),
            td(l.status === 'upcoming' ? h('button', { type: 'button', class: 'secondary', 'aria-label': `Record payment due ${day(l.dueDate)}`, onClick: () => act('bonds', () => { recordPayment(ctx, state.actor, { debtId: selDebt.id, lineId: l.id, paidOn: l.dueDate, amount: round2(l.principalDue + l.interestDue) }); flash('bonds', 'ok', `Payment of ${money(round2(l.principalDue + l.interestDue))} recorded for ${day(l.dueDate)}.`); }) }, 'Record payment') : ''))),
          { numeric: [1, 2, 3] })
        : h('p', { class: 'empty' }, 'No payment schedule yet: this issuance has no rate or dates set.')) : null,
    h('section', { class: 'panel' },
      h('h2', {}, 'Due-payment automation'),
      h('form', { onSubmit: (e) => { e.preventDefault(); act('bonds', () => { const run = processDuePayments(ctx, 'sys-scheduler', { asOf: state.dueAsOf }); state.lastDue = run; const notSent = run.processed.filter((p) => p.reminder.status !== 'sent'); flash('bonds', notSent.length ? 'bad' : 'ok', `Due-payment job as of ${day(run.asOf)}: ${run.processed.length} new payment(s) reported and reminded, ${run.alreadyReported} already reported earlier.`, notSent.length ? notSent.map((p) => `Reminder NOT sent for ${p.report.seriesName} due ${p.report.dueDate}: no active disclosure officer`) : null); }); } },
        h('div', { class: 'fields' }, h('div', { class: 'field' }, h('label', { for: 'due-asof' }, 'Run as of'), h('input', { id: 'due-asof', type: 'date', value: state.dueAsOf, onInput: (e) => { state.dueAsOf = e.target.value; } }), h('span', { class: 'hint' }, 'Runs as the scheduled job; pick a later date to see payments fall due'))),
        h('div', { class: 'actions' }, h('button', { type: 'submit' }, 'Run due-payment job')))),
    h('div', { class: 'grid' },
      h('section', { class: 'panel' }, table('Financial reports produced', ['Due', 'Series', 'Principal', 'Interest', 'Produced'],
        reports.slice(0, 10).map((r) => h('tr', {}, td(day(r.dueDate)), td(r.seriesName), td(money(r.principal), 'num'), td(money(r.interest), 'num'), td(when(r.generatedAt)))), { numeric: [2, 3] })),
      h('section', { class: 'panel' }, table('EMMA disclosure reminders', ['Respond by', 'Recipient', 'Status', 'Message'],
        reminders.slice(0, 10).map((r) => h('tr', {}, td(day(r.respondBy)), td(r.recipientName ?? '—'), td(badge(r.status)), td(r.message)))))));
}

// ---------- STORY-019: Debt management platform (system of record) ----------
const PF_FIELDS = [['name', 'Name'], ['debtType', 'Type'], ['originalAmount', 'Original amount (USD)'], ['outstandingBalance', 'Outstanding balance (USD)'], ['issueDate', 'Issue date'], ['maturityDate', 'Maturity date'], ['interestRate', 'Interest rate (%)'], ['rateType', 'Rate type'], ['coverageRatio', 'Coverage ratio (x)'], ['status', 'Status'], ['owner', 'Owner']];
function platformScreen() {
  const reg = store.read('obligationRegister');
  const debts = listDebts(ctx);
  const v = state.pfVerify;
  const canManage = canDo(ctx, state.actor, 'register.manage');
  const sel = reg.find((r) => r.debtId === state.pfSel) ?? null;
  const f = state.pfForm;
  const pfField = ([k, label]) => {
    const id = `pf-${k}`;
    const opts = k === 'debtType' ? DEBT_TYPES : k === 'status' ? DEBT_STATUSES : k === 'rateType' ? RATE_TYPES : k === 'owner' ? null : undefined;
    const control = k === 'owner'
      ? h('select', { id, onChange: (e) => { f[k] = e.target.value; } }, people().map((p) => h('option', { value: p.id, selected: f[k] === p.id ? true : null }, `${p.display_name}${p.active ? '' : ' (deactivated)'}`)))
      : opts ? h('select', { id, onChange: (e) => { f[k] = e.target.value; } }, opts.map((o) => h('option', { value: o, selected: f[k] === o ? true : null }, o)))
        : h('input', { id, type: k.endsWith('Date') ? 'date' : 'text', inputmode: /Amount|Balance|Rate|Ratio/.test(k) ? 'decimal' : null, value: f[k], 'aria-invalid': state.invalid.pf?.has(k) ? 'true' : null, onInput: (e) => { f[k] = e.target.value; } });
    return h('div', { class: 'field' }, h('label', { for: id }, label), control);
  };
  const row = (d) => { const r = reg.find((x) => x.debtId === d.id); const vr = v?.rows.find((x) => x.debtId === d.id); return h('tr', { 'aria-selected': d.id === state.pfSel ? 'true' : null },
    td(d.name), td(r ? r.id : '—'), td(String(d.version), 'num'), td(r ? String(r.versions.length) : '0', 'num'), td(r ? h('span', { class: 'mono' }, `${r.latestHash.slice(0, 16)}…`) : 'not registered'),
    td(vr ? [badge(vr.status, vr.status === 'verified' ? 'ok' : 'failed'), vr.issues.length ? h('ul', { class: 'small' }, vr.issues.map((i) => h('li', {}, i))) : null] : '—'), td(vr ? vr.ledger : '—'),
    td(r ? h('button', { type: 'button', class: 'link', 'aria-label': `Version history of ${d.name}`, onClick: () => { state.pfSel = d.id; render(); document.getElementById('pf-hist-h')?.focus(); } }, 'History') : '')); };
  return h('div', {},
    h('h1', {}, 'Debt management platform'),
    h('p', { class: 'lede' }, 'The system of record for every debt obligation. Each obligation has one register entry and a version history in which every version carries the SHA-256 of the record and of the version before it, so a change made outside the platform, or a rewritten history, is found by verification. A new obligation is read back and confirmed before it counts as recorded. Working in the demo on sample data.'),
    h('div', { class: 'kpis' },
      kpi('Obligations on the book', String(debts.length), `${reg.length} registered`),
      kpi('Verified', v ? `${v.verified} of ${v.rows.length}` : '—', v ? (v.inconsistent ? `${v.inconsistent} inconsistent` : 'consistent') : 'run verification')),
    h('section', { class: 'panel' }, h('div', { class: 'actions' },
      canManage ? h('button', { type: 'button', class: 'secondary', onClick: () => act('platform', async () => { const r = await registerBaseline(ctx, state.actor); flash('platform', 'ok', r.added.length ? `Registered ${r.added.length} obligation(s) already on the book: ${r.added.join(', ')}.` : 'Every obligation is already registered.'); }) }, 'Register existing obligations') : null,
      h('button', { type: 'button', onClick: () => act('platform', async () => { const r = await verifySystemOfRecord(ctx, state.actor); state.pfVerify = r; flash('platform', r.inconsistent ? 'bad' : 'ok', `System of record verified: ${r.verified} of ${r.rows.length} obligations consistent${r.caughtUp.length ? `; registered audited changes made on other screens for ${r.caughtUp.join(', ')}` : ''}.`, r.rows.filter((x) => x.issues.length).map((x) => `${x.name}: ${x.issues.join('; ')}`)); }) }, 'Verify the system of record'))),
    flashBox('platform'),
    h('section', { class: 'panel' }, table('Register of debt obligations', ['Obligation', 'Record id', 'Version', 'Versions', 'Latest SHA-256', 'Verification', 'TxDOT ledger copy', ''], debts.map(row), { numeric: [2, 3] })),
    sel ? h('section', { class: 'panel', 'aria-labelledby': 'pf-hist-h' }, h('h2', { id: 'pf-hist-h', tabindex: '-1' }, `Version history — ${debts.find((d) => d.id === sel.debtId)?.name ?? sel.debtId}`),
      table('Versions (each links to the one before)', ['Version', 'When', 'By', 'How', 'SHA-256', 'Previous', 'Audit entry'],
        [...sel.versions].reverse().map((x) => h('tr', {}, td(String(x.version), 'num'), td(when(x.at)), td(personName(x.by)), td(x.kind), td(h('span', { class: 'mono' }, `${x.hash.slice(0, 16)}…`)), td(x.prevHash ? h('span', { class: 'mono' }, `${x.prevHash.slice(0, 16)}…`) : '—'), td(x.auditId ?? '—'))), { numeric: [0] })) : null,
    canManage ? h('section', { class: 'panel' }, h('form', { 'aria-labelledby': 'pf-new-h', onSubmit: (e) => { e.preventDefault(); act('platform', async () => {
      const r = await enterObligation(ctx, state.actor, f);
      state.pfForm = { ...fresh().pfForm };
      state.pfSel = r.debt.id;
      flash('platform', 'ok', `${r.debt.name} recorded as ${r.debt.id} in the system of record (${r.register.id}, version 1), read back and confirmed against SHA-256 ${r.register.latestHash.slice(0, 16)}….`);
    }, 'pf'); } },
      h('h2', { id: 'pf-new-h' }, 'Enter a debt obligation'),
      h('div', { class: 'fields' }, PF_FIELDS.map(pfField)),
      h('div', { class: 'actions' }, h('button', { type: 'submit' }, 'Record obligation')))) : h('p', { class: 'msg msg--info' }, `Read-only: ${personName(state.actor)} can verify the system of record where the role allows; debt managers and administrators enter and revise obligations (revise on Debt records management).`));
}

// ---------- STORY-017: Documentation portal ----------
// The status is worked out asynchronously (SHA-256 checks) and refreshed whenever the audit trail or the actor changes.
async function refreshDocs(key) {
  try {
    await docsBaseline(ctx, state.actor);
    state.dcStatus = await documentationStatus(ctx, state.actor);
  } catch (err) {
    state.dcStatus = { error: err.message };
    console.warn(`Documentation status not available: ${err.message}`);
  }
  state.dcKey = key;
  if (route() === 'docs') render();
}
function docsScreen() {
  const canRead = canDo(ctx, state.actor, 'docs.read');
  if (!canRead) return h('div', {}, h('h1', {}, 'Documentation portal'), h('p', { class: 'msg msg--info' }, `${personName(state.actor)} cannot read the documentation: the role does not include it, or the account is deactivated. The role guides are also kept in the repository under docs/training/.`));
  const key = `${state.actor}:${store.read('audit').length}`;
  if (state.dcKey !== key) { state.dcKey = key; refreshDocs(key); }
  const st = state.dcStatus;
  const docs = store.read('documents');
  const feedback = store.read('docFeedback').slice().reverse();
  const sel = docs.find((d) => d.id === state.dcSel && d.versions) ?? null;
  const selStatus = sel && st?.documents?.find((d) => d.id === sel.id);
  const me = store.get('people', state.actor);
  const canEdit = sel && (me?.role === 'administrator' || sel.owner === state.actor);
  const rep = state.dcReport;
  const ed = state.dcEdit;
  if (sel && !sel.sections.some((x) => x.feature === rep.feature)) rep.feature = sel.sections[0]?.feature ?? '';
  if (sel && !sel.sections.some((x) => x.feature === ed.feature)) { ed.feature = sel.sections[0]?.feature ?? ''; ed.text = sel.sections[0]?.text ?? ''; }
  const openReports = sel ? feedback.filter((f) => f.docId === sel.id && f.status === 'open') : [];
  const inv = (f, k) => (state.invalid[f]?.has(k) ? 'true' : null);
  return h('div', {},
    h('h1', {}, 'Documentation portal'),
    h('p', { class: 'lede' }, `User guides, the architecture summary and release notes under version control: every saved version gets a new number and the SHA-256 of its content, chained to the version before. The portal checks that every workspace screen has a user-guide section and flags a document when a system update changes a feature it covers, or when a report of outdated text is open. Reports should be answered within ${FEEDBACK_TARGET_DAYS} days, a PROPOSED target. Working in the demo on sample documents.`),
    h('section', { class: 'panel', 'aria-labelledby': 'dc-st-h' },
      h('h2', { id: 'dc-st-h' }, 'Documentation status'),
      !st ? h('p', { class: 'muted' }, 'Checking the documentation…')
        : st.error ? h('div', { class: 'msg msg--bad', role: 'alert' }, st.error)
        : st.complete && st.upToDate ? h('p', {}, badge('complete', 'ok'), ' ', badge('up to date', 'ok'), ` Every workspace screen has a user-guide section; no document is out of date; ${st.openReports} open report(s).`)
        : h('div', { class: 'msg msg--warn' }, h('strong', {}, st.complete ? 'Some documentation is out of date:' : 'The documentation is incomplete or out of date:'),
          h('ul', {}, [...st.missing.map((m) => h('li', {}, `No user-guide section for ${m.label}.`)), ...st.documents.filter((d) => !d.upToDate).map((d) => h('li', {}, `${d.title} (version ${d.version}): ${d.reasons.join('; ')}.`))]))),
    flashBox('docs'),
    h('section', { class: 'panel' }, table('Documents', ['Document', 'Type', 'Version', 'Updated', 'Owner', 'Status', ''],
      docs.map((d) => { const ds = st?.documents?.find((x) => x.id === d.id); return h('tr', { 'aria-selected': d.id === state.dcSel ? 'true' : null }, td(h('span', {}, d.title, h('br'), h('span', { class: 'muted small' }, d.id))), td(d.itemType), td(d.version), td(day(d.updatedOn)), td(personName(d.owner)),
        td(ds ? badge(ds.upToDate ? 'up to date' : 'out of date', ds.upToDate ? 'ok' : 'failed') : '—'),
        td(h('button', { type: 'button', class: 'link', 'aria-label': `Open ${d.title}`, onClick: () => act('docs', async () => { const r = await openDocument(ctx, state.actor, d.id); state.dcSel = r.doc.id; state.dcEdit = { feature: '', text: '', summary: '', resolves: [] }; }) }, 'Open'))); }))),
    sel ? h('section', { class: 'panel', 'aria-labelledby': 'dc-doc-h' },
      h('h2', { id: 'dc-doc-h' }, `${sel.title}, version ${sel.version}`),
      selStatus && !selStatus.upToDate ? h('div', { class: 'msg msg--warn' }, h('strong', {}, 'This document may be out of date:'), h('ul', {}, selStatus.reasons.map((r) => h('li', {}, r)))) : h('p', {}, badge('up to date', 'ok')),
      sel.sections.map((x) => h('div', { class: 'stack-sm' }, h('h3', {}, x.heading), h('p', {}, x.text))),
      table('Version history', ['Version', 'When', 'Who', 'What changed', 'SHA-256'], sel.versions.slice().reverse().map((v) => h('tr', {}, td(v.version), td(when(v.at)), td(personName(v.by)), td(v.summary), td(h('code', {}, `${v.hash.slice(0, 16)}…`))))),
      h('form', { 'aria-labelledby': 'dc-rep-h', onSubmit: (e) => { e.preventDefault(); act('docs', () => {
        const f = reportOutdated(ctx, state.actor, { docId: sel.id, feature: rep.feature, note: rep.note });
        state.dcReport = { feature: rep.feature, note: '' };
        flash('docs', 'ok', `Report ${f.id} logged on ${sel.title} version ${f.docVersion}. An update is due by ${when(f.dueBy)} (proposed target).`);
      }, 'dc-rep'); } },
        h('h3', { id: 'dc-rep-h' }, 'Report outdated documentation'),
        h('div', { class: 'fields' },
          h('div', { class: 'field' }, h('label', { for: 'dc-rep-feature' }, 'Section'), h('select', { id: 'dc-rep-feature', onChange: (e) => { rep.feature = e.target.value; } }, sel.sections.map((x) => h('option', { value: x.feature, selected: rep.feature === x.feature ? true : null }, x.heading)))),
          h('div', { class: 'field' }, h('label', { for: 'dc-rep-note' }, 'What is out of date'), h('input', { id: 'dc-rep-note', value: rep.note, 'aria-invalid': inv('dc-rep', 'note'), onInput: (e) => { rep.note = e.target.value; } }))),
        h('div', { class: 'actions' }, h('button', { type: 'submit' }, 'Report as outdated'))),
      canEdit ? h('form', { 'aria-labelledby': 'dc-ed-h', onSubmit: (e) => { e.preventDefault(); act('docs', async () => {
        const d = await updateDocument(ctx, state.actor, { docId: sel.id, expectedVersion: sel.version, feature: ed.feature, text: ed.text, summary: ed.summary, resolves: ed.resolves });
        state.dcEdit = { feature: ed.feature, text: '', summary: '', resolves: [] };
        flash('docs', 'ok', `${d.title} saved as version ${d.version} (SHA-256 ${d.versions.at(-1).hash.slice(0, 12)}…)${ed.resolves.length ? `; resolves ${ed.resolves.join(', ')}` : ''}.`);
      }, 'dc-ed'); } },
        h('h3', { id: 'dc-ed-h' }, 'Save a new version'),
        h('div', { class: 'fields' },
          h('div', { class: 'field' }, h('label', { for: 'dc-ed-feature' }, 'Section to update'), h('select', { id: 'dc-ed-feature', onChange: (e) => { ed.feature = e.target.value; ed.text = sel.sections.find((x) => x.feature === e.target.value)?.text ?? ''; render(); } }, sel.sections.map((x) => h('option', { value: x.feature, selected: ed.feature === x.feature ? true : null }, x.heading)))),
          h('div', { class: 'field' }, h('label', { for: 'dc-ed-summary' }, 'What changed'), h('input', { id: 'dc-ed-summary', value: ed.summary, 'aria-invalid': inv('dc-ed', 'summary'), onInput: (e) => { ed.summary = e.target.value; } }))),
        h('div', { class: 'field' }, h('label', { for: 'dc-ed-text' }, 'Section text'), h('textarea', { id: 'dc-ed-text', rows: '4', 'aria-invalid': inv('dc-ed', 'text'), onInput: (e) => { ed.text = e.target.value; } }, ed.text)),
        openReports.length ? h('fieldset', { class: 'checks' }, h('legend', {}, 'Resolves these reports'),
          openReports.map((f) => h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: ed.resolves.includes(f.id), onChange: (e) => { ed.resolves = e.target.checked ? [...ed.resolves, f.id] : ed.resolves.filter((x) => x !== f.id); } }), ` ${f.id}: ${f.note}`))) : null,
        h('div', { class: 'actions' }, h('button', { type: 'submit' }, 'Save new version'))) : h('p', { class: 'small muted' }, `Only the owner (${personName(sel.owner)}) or an administrator saves new versions of this document.`)) : null,
    h('section', { class: 'panel' }, table(`Outdated reports (${feedback.filter((f) => f.status === 'open').length} open)`, ['Report', 'Document', 'Section', 'Reported by', 'Reported', 'Update due (proposed)', 'Status'],
      feedback.map((f) => h('tr', {}, td(h('span', {}, f.id, h('br'), h('span', { class: 'muted small' }, f.note))), td(`${f.docId} v${f.docVersion}`), td(f.feature ?? '—'), td(f.reportedBy.name), td(when(f.reportedAt)), td(when(f.dueBy)),
        td(f.status === 'resolved' ? badge(`resolved in v${f.resolvedIn}`, 'ok') : badge(f.dueBy < ctx.now().toISOString() ? 'overdue' : 'open', f.dueBy < ctx.now().toISOString() ? 'failed' : 'medium')))))));
}

// ---------- STORY-016: Support and maintenance ----------
const TICKET_TONE = { open: 'medium', responded: 'info', resolved: 'ok' };
const UPDATE_TONE = { applied: 'ok', failed: 'failed', 'rolled back': 'failed' };
function supportScreen() {
  const canApply = canDo(ctx, state.actor, 'maintenance.apply');
  const canRequest = canDo(ctx, state.actor, 'support.request');
  const canRespond = canDo(ctx, state.actor, 'support.respond');
  const canMonitor = canDo(ctx, state.actor, 'support.monitor');
  const version = systemVersion(ctx);
  const next = availableUpdates(ctx);
  const runs = store.read('updates').slice().reverse();
  const tickets = store.read('supportTickets').slice().reverse();
  const open = tickets.filter((t) => t.status !== 'resolved');
  if (!open.some((t) => t.id === state.spTicket)) state.spTicket = open[0]?.id ?? '';
  const req = state.spReq;
  const inv = (f, k) => (state.invalid[f]?.has(k) ? 'true' : null);
  return h('div', {},
    h('h1', {}, 'Support and maintenance'),
    h('p', { class: 'lede' }, 'Maintenance runs as a background job: each update or patch is applied under a change-approval reference (the TxDOT change-approval procedure is to be agreed), in one all-or-nothing write, then checked record by record; a failed check restores the old records. Support requests are logged with a response-due time from the priority. The response targets below are PROPOSED terms for TxDOT to choose from, not commitments. Working in the demo on sample data.'),
    h('section', { class: 'panel', 'aria-labelledby': 'sp-up-h' },
      h('h2', { id: 'sp-up-h' }, 'Updates and patches'),
      h('p', {}, 'System version: ', h('strong', {}, version), next.length ? ` · ${next.length} available` : ' · up to date'),
      table('Available updates', ['Version', 'Kind', 'Needs', 'What it changes'], next.map((u) => h('tr', {}, td(u.version), td(u.kind), td(u.requires), td(u.notes)))),
      canApply && next.length ? h('form', { 'aria-labelledby': 'sp-apply-h', onSubmit: (e) => { e.preventDefault(); const fault = state.spFault || null; state.spFault = ''; act('support', () => {
        // A failure drill runs once; the selector goes back to "none" afterwards.
        const r = applyUpdate(ctx, state.actor, { version: next[0].version, changeApproval: state.spApproval, fault });
        state.spApproval = '';
        flash('support', 'ok', `Update ${r.version} applied and checked: ${r.records} record(s) migrated, the system is now on ${r.version}.`);
      }, 'sp-apply'); } },
        h('h3', { id: 'sp-apply-h' }, `Apply ${next[0].version}`),
        h('div', { class: 'fields' },
          h('div', { class: 'field' }, h('label', { for: 'sp-approval' }, 'Change-approval reference'), h('input', { id: 'sp-approval', value: state.spApproval, 'aria-invalid': inv('sp-apply', 'changeApproval'), onInput: (e) => { state.spApproval = e.target.value; } }), h('span', { class: 'hint' }, 'For example CAB-DEMO-001 (a sample reference)')),
          h('div', { class: 'field' }, h('label', { for: 'sp-fault' }, 'Failure drill (demo)'), h('select', { id: 'sp-fault', onChange: (e) => { state.spFault = e.target.value; } }, [['', 'none: apply normally'], ['store-down', 'downtime during the update'], ['bad-patch', 'patch applied wrongly']].map(([v, t]) => h('option', { value: v, selected: state.spFault === v ? true : null }, t))))),
        h('div', { class: 'actions' }, h('button', { type: 'submit' }, `Apply update ${next[0].version}`))) : canApply ? null : h('p', { class: 'small muted' }, 'Administrators and the scheduled maintenance job apply updates.'),
      table('Update history', ['Run', 'Version', 'Status', 'Applied by', 'Change approval', 'Started', 'Finished', 'Detail'],
        runs.map((u) => h('tr', {}, td(u.id), td(`${u.from} → ${u.version}`), td(badge(u.status, UPDATE_TONE[u.status])), td(u.appliedBy.name), td(u.changeApproval), td(when(u.startedAt)), td(when(u.finishedAt)), td(u.message ?? `${u.records} record(s) migrated`))))),
    flashBox('support'),
    h('section', { class: 'panel', 'aria-labelledby': 'sp-req-h' },
      h('h2', { id: 'sp-req-h' }, 'Request support'),
      canRequest ? h('form', { onSubmit: (e) => { e.preventDefault(); act('support', () => {
        const t = requestSupport(ctx, state.actor, req);
        state.spReq = { summary: '', detail: '', priority: 'P3' };
        flash('support', 'ok', `Support request ${t.id} logged (${t.priority}). A response is due by ${when(t.responseDue)} under the proposed target.`);
      }, 'sp-req'); } },
        h('div', { class: 'fields' },
          h('div', { class: 'field' }, h('label', { for: 'sp-summary' }, 'What is wrong'), h('input', { id: 'sp-summary', value: req.summary, 'aria-invalid': inv('sp-req', 'summary'), onInput: (e) => { req.summary = e.target.value; } })),
          h('div', { class: 'field' }, h('label', { for: 'sp-detail' }, 'Detail (optional)'), h('input', { id: 'sp-detail', value: req.detail, onInput: (e) => { req.detail = e.target.value; } })),
          h('div', { class: 'field' }, h('label', { for: 'sp-priority' }, 'Priority'), h('select', { id: 'sp-priority', onChange: (e) => { req.priority = e.target.value; } }, SUPPORT_TIERS.map((t) => h('option', { value: t.id, selected: req.priority === t.id ? true : null }, `${t.id}: ${t.label}`))))),
        h('div', { class: 'actions' }, h('button', { type: 'submit' }, 'Request support'))) : h('p', { class: 'small muted' }, `${personName(state.actor)} answers support requests rather than raising them.`),
      table('Response targets (PROPOSED, not commitments)', ['Priority', 'Meaning', 'First response within', 'Status'], SUPPORT_TIERS.map((t) => h('tr', {}, td(t.id), td(t.label), td(`${t.responseHours} h`, 'num'), td(badge(t.status, 'info')))))),
    h('section', { class: 'panel', 'aria-labelledby': 'sp-tk-h' },
      h('h2', { id: 'sp-tk-h' }, 'Support requests'),
      canMonitor ? h('form', { onSubmit: (e) => { e.preventDefault(); act('support', () => {
        const asOf = new Date(ctx.now().getTime() + Number(state.spAhead) * 3600000).toISOString();
        const r = checkSupportSla(ctx, state.actor, { asOf });
        flash('support', r.escalated.length ? 'bad' : 'ok', r.escalated.length ? `Delayed response: ${r.escalated.join(', ')} had no response by the target and were escalated to administrators.` : `Response check as of ${when(asOf)}: every open request is within its target.`);
      }); } },
        h('div', { class: 'fields' }, h('div', { class: 'field' }, h('label', { for: 'sp-ahead' }, 'Run the response check as of'), h('select', { id: 'sp-ahead', onChange: (e) => { state.spAhead = e.target.value; } }, [['0', 'now'], ['2', 'in 2 hours'], ['8', 'in 8 hours'], ['30', 'in 30 hours'], ['96', 'in 4 days']].map(([v, t]) => h('option', { value: v, selected: state.spAhead === v ? true : null }, t))), h('span', { class: 'hint' }, 'Also runs as the scheduled job; a later time shows what a delay looks like'))),
        h('div', { class: 'actions' }, h('button', { type: 'submit' }, 'Run response check'))) : null,
      table(`${tickets.length} request(s), newest first`, ['Request', 'Priority', 'Asked by', 'Asked', 'Response due', 'Status', 'First response', 'Latest'],
        tickets.map((t) => h('tr', {}, td(h('span', {}, t.id, h('br'), h('span', { class: 'muted small' }, t.summary))), td(t.priority), td(t.requestedBy.name), td(when(t.requestedAt)), td(when(t.responseDue)),
          td(h('span', {}, badge(t.status, TICKET_TONE[t.status]), t.escalated ? [' ', badge('escalated', 'failed')] : null)),
          td(t.firstResponseAt ? h('span', {}, when(t.firstResponseAt), ' ', badge(t.metTarget ? 'on time' : 'late', t.metTarget ? 'ok' : 'failed')) : '—'),
          td(t.resolution ? `Resolved: ${t.resolution}` : t.messages.at(-1)?.message ?? '—')))),
      canRespond && open.length ? h('form', { 'aria-labelledby': 'sp-resp-h', onSubmit: (e) => { e.preventDefault(); const resolve = e.submitter?.value === 'resolve'; act('support', () => {
        const t = resolve ? resolveTicket(ctx, state.actor, { ticketId: state.spTicket, resolution: state.spMsg }) : respondToTicket(ctx, state.actor, { ticketId: state.spTicket, message: state.spMsg });
        state.spMsg = '';
        flash('support', 'ok', resolve ? `${t.id} resolved.` : `Response recorded on ${t.id}${t.messages.length === 1 ? (t.metTarget ? ', within the response target' : ', AFTER the response target') : ''}.`);
      }, 'sp-resp'); } },
        h('h3', { id: 'sp-resp-h' }, 'Respond to a request'),
        h('div', { class: 'fields' },
          h('div', { class: 'field' }, h('label', { for: 'sp-ticket' }, 'Request'), h('select', { id: 'sp-ticket', onChange: (e) => { state.spTicket = e.target.value; } }, open.map((t) => h('option', { value: t.id, selected: state.spTicket === t.id ? true : null }, `${t.id}: ${t.summary}`)))),
          h('div', { class: 'field' }, h('label', { for: 'sp-msg' }, 'Response or resolution'), h('input', { id: 'sp-msg', value: state.spMsg, 'aria-invalid': inv('sp-resp', 'message') || inv('sp-resp', 'resolution'), onInput: (e) => { state.spMsg = e.target.value; } }))),
        h('div', { class: 'actions' }, h('button', { type: 'submit', value: 'respond' }, 'Send response'), h('button', { type: 'submit', value: 'resolve', class: 'secondary' }, 'Resolve'))) : null));
}

// ---------- STORY-018: Disclosure tracking ----------
const FILING_TONE = { filed: 'ok', 'in progress': 'info', 'not started': 'medium', overdue: 'failed' };
function disclosuresScreen() {
  const canView = canDo(ctx, state.actor, 'disclosure.view');
  const canManage = canDo(ctx, state.actor, 'disclosure.manage');
  const filings = store.read('disclosures').sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const reminders = store.read('disclosureReminders').sort((a, b) => b.lastAttemptAt.localeCompare(a.lastAttemptAt));
  const debtName = (id) => store.get('debts', id)?.name ?? id;
  let hist = null;
  if (canView && filings.some((f) => f.id === state.dsSel)) hist = disclosureHistory(ctx, state.actor, state.dsSel);
  const ev = state.dsEvent;
  const evField = (k, label, opts = {}) => h('div', { class: 'field' }, h('label', { for: `ds-${k}` }, label),
    opts.options ? h('select', { id: `ds-${k}`, onChange: (e) => { ev[k] = e.target.value; render(); } }, opts.options.map(([v, t]) => h('option', { value: v, selected: ev[k] === v ? true : null }, t)))
      : h('input', { id: `ds-${k}`, type: opts.type ?? 'text', value: ev[k], 'aria-invalid': state.invalid.ds?.has(k) ? 'true' : null, onInput: (e) => { ev[k] = e.target.value; } }));
  return h('div', {},
    h('h1', {}, 'Disclosure tracking'),
    h('p', { class: 'lede' }, `Continuing-disclosure filings with automated reminders and a full audit history. The reminder job sends each filing's 30-day, 7-day, 1-day and overdue reminder once to every active disclosure officer, as an in-app notice (the demo sends no email). A reminder that cannot be delivered is recorded as not sent, retried up to ${MAX_ATTEMPTS} times, then raised to administrators. Working in the demo on sample data; filing references are free text, with no EMMA connection.`),
    h('section', { class: 'panel' },
      h('form', { onSubmit: (e) => { e.preventDefault(); act('disclosures', () => {
        const r = runDisclosureReminders(ctx, state.actor, { asOf: state.dsAsOf });
        flash('disclosures', r.failed ? 'bad' : 'ok', `Reminder job as of ${day(r.asOf)}: ${r.sent} sent, ${r.failed} not sent, ${r.reminders.filter((x) => x.skipped).length} already sent earlier.`, r.reminders.filter((x) => !x.skipped).map((x) => `${x.status === 'sent' ? 'Sent' : 'NOT sent'}: ${x.message}${x.error ? ` (${x.error})` : ''}`));
      }); } },
        h('div', { class: 'fields' }, h('div', { class: 'field' }, h('label', { for: 'ds-asof' }, 'Run reminders as of'), h('input', { id: 'ds-asof', type: 'date', value: state.dsAsOf, onInput: (e) => { state.dsAsOf = e.target.value; } }), h('span', { class: 'hint' }, 'Also runs as the scheduled job; pick a later date to see later stages'))),
        h('div', { class: 'actions' }, h('button', { type: 'submit' }, 'Run reminder job')))),
    flashBox('disclosures'),
    h('section', { class: 'panel' }, table(`Filings (stage as of ${day(state.dsAsOf)})`, ['Filing', 'Debt', 'Type', 'Due', 'Status', 'Reminder stage', ''],
      filings.map((f) => { const s = reminderStage(f, state.dsAsOf); return h('tr', { 'aria-selected': f.id === state.dsSel ? 'true' : null }, td(f.id), td(debtName(f.debtId)), td(f.filingType), td(day(f.dueDate)), td(badge(f.status, FILING_TONE[f.status])), td(s ? s.label : f.filedOn ? `filed ${day(f.filedOn)}` : 'not yet due'),
        td(h('button', { type: 'button', class: 'link', 'aria-label': `Open history of ${f.id}`, onClick: () => { state.dsSel = f.id; state.flash.disclosures = null; render(); document.getElementById('ds-hist-h')?.focus(); } }, 'History'))); }))),
    hist ? h('section', { class: 'panel', 'aria-labelledby': 'ds-hist-h' },
      h('h2', { id: 'ds-hist-h', tabindex: '-1' }, `Audit history — ${hist.filing.id}, ${hist.filing.filingType} for ${debtName(hist.filing.debtId)}`),
      hist.complete ? h('p', {}, badge('history complete', 'ok'), ' every event, reminder and filing has its audit entry') : h('div', { class: 'msg msg--warn' }, h('strong', {}, 'Audit history incomplete:'), h('ul', {}, hist.gaps.map((g) => h('li', {}, g)))),
      canManage ? h('form', { 'aria-labelledby': 'ds-ev-h', onSubmit: (e) => { e.preventDefault(); act('disclosures', () => {
        const r = recordDisclosureEvent(ctx, state.actor, { filingId: hist.filing.id, ...ev });
        state.dsEvent = { ...fresh().dsEvent };
        flash('disclosures', 'ok', `Logged ${r.event.id} (${r.event.kind}) on ${r.filing.id} by ${r.event.by.name}. Filing status: ${r.filing.status}${r.filing.late ? ' (filed late)' : ''}.`);
      }, 'ds'); } },
        h('h3', { id: 'ds-ev-h' }, 'Log a disclosure event'),
        h('div', { class: 'fields' },
          evField('kind', 'Event', { options: [['started', 'work started'], ['filed', 'filed'], ['note', 'note']] }),
          ev.kind === 'filed' ? [evField('filedOn', 'Filed on', { type: 'date' }), evField('reference', 'Filing reference')] : null,
          ev.kind === 'note' ? evField('note', 'Note') : null),
        h('div', { class: 'actions' }, h('button', { type: 'submit' }, 'Log event'))) : h('p', { class: 'small muted' }, 'Read-only: disclosure officers, debt managers and administrators log disclosure events.'),
      table('Filing history (time order)', ['When', 'Source', 'Who', 'Outcome', 'What'], hist.timeline.map((t) => h('tr', {}, td(when(t.at)), td(badge(t.source, t.source === 'reminder' ? 'info' : 'ok')), td(t.who), td(badge(t.outcome)), td(t.what))))) : canView ? null : h('p', { class: 'msg msg--info' }, `${personName(state.actor)}'s role does not include disclosure history.`),
    h('section', { class: 'panel' }, table('Reminders', ['Last attempt', 'Filing', 'Stage', 'Status', 'Attempts', 'Recipients', 'Detail'],
      reminders.map((r) => h('tr', {}, td(when(r.lastAttemptAt)), td(r.filingId), td(r.stage), td(badge(r.status, r.status === 'sent' ? 'sent' : 'not-sent')), td(`${r.attempts} of ${MAX_ATTEMPTS}`, 'num'), td(r.recipients.map((x) => x.name).join(', ') || 'nobody'), td(r.error ?? r.channel ?? '')))) ));
}

// ---------- STORY-015: Accounting dashboard ----------
const SCH_TONE = { generated: 'ok', retired: 'not-applicable', excluded: 'info', incomplete: 'incomplete', inconsistent: 'failed', failed: 'failed' };
function accountingScreen() {
  const run = store.read('accountingRuns').at(-1) ?? null;
  const report = store.read('gasbReports').at(-1) ?? null;
  const sel = run?.schedules.find((s) => s.debtId === state.acDebt && s.status === 'generated') ?? null;
  const log = auditLog(ctx).filter((e) => e.recordType === 'Accounting schedule' || e.recordType === 'GASB report').slice(0, 10);
  return h('div', {},
    h('h1', {}, 'Accounting dashboard'),
    h('p', { class: 'lede' }, `Automated debt accounting schedules by TxDOT fiscal year (September 1 to August 31) and the long-term debt note support. ${GASB_SCOPE} Which debts count as direct borrowings is a demo assumption (loans) for TxDOT to confirm.`),
    h('section', { class: 'panel' },
      h('form', { onSubmit: (e) => { e.preventDefault(); act('accounting', () => {
        const r = generateAccountingSchedules(ctx, state.actor, { asOf: state.acAsOf });
        flash('accounting', r.problems.length ? 'warn' : 'ok', r.reused ? `Schedules as of ${day(r.asOf)} are already up to date (${r.id}); nothing changed since they were generated.` : `Schedule run ${r.id} as of ${day(r.asOf)}: ${r.schedules.filter((s) => s.status === 'generated').length} debt(s) scheduled to maturity${r.problems.length ? '. Not generated:' : '.'}`, r.problems.length ? r.problems : null);
      }, 'ac'); } },
        h('div', { class: 'fields' }, h('div', { class: 'field' }, h('label', { for: 'ac-asof' }, 'Schedules as of'), h('input', { id: 'ac-asof', type: 'date', value: state.acAsOf, onInput: (e) => { state.acAsOf = e.target.value; } }))),
        h('div', { class: 'actions' },
          h('button', { type: 'submit' }, 'Generate accounting schedules'),
          h('button', { type: 'button', class: 'secondary', onClick: () => act('accounting', () => { const g = generateGasbReport(ctx, state.actor); flash('accounting', g.compliant ? 'ok' : 'bad', `${g.title} (${g.id}): ${g.status}.`, g.checks.filter((x) => x.status !== 'pass').map((x) => `${x.label}: ${x.detail}`)); }) }, 'Generate GASB report')))),
    flashBox('accounting'),
    run ? h('section', { class: 'panel' }, table(`Schedule run ${run.id} · as of ${day(run.asOf)} · ${run.fiscalYear} · by ${run.generatedBy.name}`, ['Debt', 'Schedule', 'Years', 'Balance', 'Detail', ''],
      run.schedules.map((s) => h('tr', { 'aria-selected': s.debtId === state.acDebt ? 'true' : null }, td(s.name), td(badge(s.status, SCH_TONE[s.status])), td(s.years ? String(s.years.length) : '—', 'num'), td(s.balance == null ? '—' : money(s.balance), 'num'), td(s.reason ?? (s.assumptions ?? []).join('; ')),
        td(s.status === 'generated' ? h('button', { type: 'button', class: 'link', 'aria-label': `Show schedule for ${s.name}`, onClick: () => { state.acDebt = s.debtId; render(); document.getElementById('ac-sel-h')?.focus(); } }, 'Show') : ''))),
      { numeric: [2, 3] })) : h('p', { class: 'empty' }, 'No schedules generated yet.'),
    sel ? h('section', { class: 'panel', 'aria-labelledby': 'ac-sel-h' }, h('h2', { id: 'ac-sel-h', tabindex: '-1' }, `Accounting schedule — ${sel.name}`),
      table(`${sel.rate}% ${sel.rateType ?? ''} · by fiscal year`, ['Fiscal year', 'Beginning', 'Principal', 'Interest', 'Ending'],
        sel.years.map((y) => h('tr', {}, td(y.fiscalYear), td(money(y.beginning), 'num'), td(money(y.principal), 'num'), td(money(y.interest), 'num'), td(money(y.ending), 'num'))), { numeric: [1, 2, 3, 4] })) : null,
    report ? h('section', { class: 'panel', 'aria-labelledby': 'gasb-h' },
      h('h2', { id: 'gasb-h' }, report.title),
      h('p', {}, badge(report.status, report.compliant ? 'ok' : 'failed'), ` · from ${report.runId} · ${when(report.generatedAt)} by ${report.generatedBy.name} (${report.generatedBy.role})`),
      table('Changes in long-term debt', ['Class', 'Beginning', 'Additions', 'Reductions', 'Ending', 'Due within one year'],
        report.rollforward.map((r) => h('tr', {}, td(r.label), td(money(r.beginning), 'num'), td(money(r.additions), 'num'), td(money(r.reductions), 'num'), td(money(r.ending), 'num'), td(money(r.dueWithinOneYear), 'num'))), { numeric: [1, 2, 3, 4, 5] }),
      h('p', { class: 'small muted' }, 'Beginning balance is derived: the balance today plus principal repaid since the fiscal year began, less debt issued in the year.'),
      Object.entries(CLASSES).map(([k, label]) => table(`Debt service requirements to maturity — ${label}`, ['Fiscal years', 'Principal', 'Interest', 'Total'],
        report.maturity[k].map((b, i) => h('tr', {}, td(i === 0 ? `${b.label} (rest of year)` : b.label), td(money(b.principal), 'num'), td(money(b.interest), 'num'), td(money(b.total), 'num'))), { numeric: [1, 2, 3] })),
      table('GASB element checks', ['Element', 'Result', 'Detail'], report.checks.map((x) => h('tr', {}, td(x.label), td(badge(x.status, x.status === 'pass' ? 'ok' : 'failed')), td(x.detail)))),
      report.excluded.length ? h('p', { class: 'small' }, `Not liabilities at the statement date: ${report.excluded.join('; ')}.`) : null) : null,
    h('section', { class: 'panel' }, table('Schedule and report log', ['When', 'User', 'Record', 'Outcome', 'Result'],
      log.map((e) => h('tr', {}, td(when(e.at)), td(`${e.actorName} (${e.actorId})`), td(`${e.recordType} ${e.recordId ?? ''}`), td(badge(e.outcome)), td(e.summary))))));
}

// ---------- STORY-014: Debt records management ----------
const REC_FIELDS = [['name', 'Name'], ['outstandingBalance', 'Outstanding balance (USD)'], ['interestRate', 'Interest rate (%)'], ['rateType', 'Rate type'], ['coverageRatio', 'Coverage ratio (x)'], ['maturityDate', 'Maturity date'], ['status', 'Status'], ['owner', 'Owner']];
function openRecord(d) {
  state.recEdit = { debtId: d.id, version: d.version, fields: Object.fromEntries(REC_FIELDS.map(([k]) => [k, d[k] == null ? '' : String(d[k])])) };
}
const PACK_TONE = { ready: 'ok', findings: 'medium', incomplete: 'failed', pass: 'ok', finding: 'medium', failed: 'failed' };
function recordsScreen() {
  const acc = checkRecordAccuracy(ctx);
  const debts = listDebts(ctx);
  const ed = state.recEdit;
  const cur = ed ? debts.find((d) => d.id === ed.debtId) : null;
  const pack = state.lastPack;
  const input = (k, label) => {
    const id = `rec-${k}`;
    const invalid = state.invalid.rec?.has(k) ? 'true' : null;
    const onInput = (e) => { ed.fields[k] = e.target.value; };
    const opts = k === 'status' ? DEBT_STATUSES.map((s) => [s, s]) : k === 'rateType' ? [['', '—'], ...RATE_TYPES.map((s) => [s, s])] : k === 'owner' ? people().map((p) => [p.id, `${p.display_name}${p.active ? '' : ' (deactivated)'}`]) : null;
    const control = opts
      ? h('select', { id, 'aria-invalid': invalid, onChange: onInput }, opts.map(([v, t]) => h('option', { value: v, selected: ed.fields[k] === v ? true : null }, t)))
      : h('input', { id, type: k === 'maturityDate' ? 'date' : 'text', inputmode: ['outstandingBalance', 'interestRate', 'coverageRatio'].includes(k) ? 'decimal' : null, value: ed.fields[k], 'aria-invalid': invalid, onInput });
    return h('div', { class: 'field' }, h('label', { for: id }, label), control);
  };
  const editForm = !canDo(ctx, state.actor, 'debt.write') ? h('p', { class: 'msg msg--info' }, `Read-only: ${personName(state.actor)} can see record accuracy and prepare audit packs where the role allows, but only debt managers and administrators update debt records.`) : cur ? h('form', { 'aria-labelledby': 'rec-edit-h', onSubmit: (e) => { e.preventDefault(); act('records', () => {
    const changes = Object.fromEntries(REC_FIELDS.map(([k]) => [k, ed.fields[k]]).filter(([k, v]) => String(cur[k] ?? '') !== v));
    const r = updateDebtRecord(ctx, state.actor, cur.id, changes, { expectedVersion: ed.version });
    openRecord(r.debt);
    flash('records', 'ok', r.changed.length ? `Saved ${r.debt.name} as version ${r.debt.version}, read back and verified; logged as ${r.auditId}:` : 'Nothing changed, so nothing was saved.', r.changed.map((k) => `${k}: ${r.before[k] ?? '—'} → ${r.after[k] ?? '—'}`));
  }, 'rec'); } },
    h('h2', { id: 'rec-edit-h', tabindex: '-1' }, `Update ${cur.name}`),
    h('p', { class: 'small muted' }, `You are editing version ${ed.version}${ed.version !== cur.version ? ` — it is now version ${cur.version}; saving will be refused until you reload` : ''}. Original amount ${money(cur.originalAmount)}, issued ${day(cur.issueDate)}.`),
    h('div', { class: 'fields' }, REC_FIELDS.map(([k, l]) => input(k, l))),
    h('div', { class: 'actions' }, h('button', { type: 'submit' }, 'Save changes'), h('button', { type: 'button', class: 'secondary', onClick: () => { openRecord(cur); state.flash.records = null; render(); } }, 'Reload record'))) : h('p', { class: 'empty' }, 'Choose a record above to update it.');
  return h('div', {},
    h('h1', {}, 'Debt records management'),
    h('p', { class: 'lede' }, 'Keep the debt book accurate and get ready for audit. An update must be made on the version you opened (a stale edit is refused, so nobody silently overwrites someone else), must be consistent with the schedule and status, and is read back and checked against its audit entry after saving. The audit preparation pack brings record accuracy, the change register, unlogged changes, payment reconciliation and refused attempts together in one step. Working in the demo on sample data.'),
    h('div', { class: 'kpis' },
      kpi('Records consistent', `${acc.accurate} of ${acc.rows.length}`, acc.inaccurate ? `${acc.inaccurate} need correcting` : 'no inconsistencies found'),
      kpi('Last audit pack', pack ? pack.id : '—', pack ? `${pack.status} · ${pack.sections.length} sections in one step` : 'none produced yet')),
    flashBox('records'),
    h('div', { class: 'grid grid--wide-left' },
      h('section', { class: 'panel' }, table(`Record accuracy as of ${day(acc.asOf)}`, ['Debt', 'Version', 'Accuracy', ''],
        acc.rows.map((r) => h('tr', { 'aria-selected': ed?.debtId === r.debtId ? 'true' : null }, td(r.name), td(String(r.version), 'num'),
          td(r.issues.length ? h('ul', { class: 'small' }, r.issues.map((i) => h('li', {}, i))) : badge('consistent', 'ok')),
          td(h('button', { type: 'button', class: 'link', 'aria-label': `Update ${r.name}`, onClick: () => { openRecord(debts.find((d) => d.id === r.debtId)); state.flash.records = null; render(); document.getElementById('rec-edit-h')?.focus(); } }, 'Update')))),
        { numeric: [1] })),
      h('section', { class: 'panel' }, editForm)),
    h('section', { class: 'panel' },
      h('h2', {}, 'Audit preparation'),
      h('form', { onSubmit: (e) => { e.preventDefault(); act('records', async () => {
        const p = await prepareAuditPack(ctx, state.actor, { periodStart: state.apStart, periodEnd: state.apEnd });
        state.lastPack = p;
        flash('records', p.status === 'incomplete' ? 'bad' : p.status === 'findings' ? 'warn' : 'ok', `${p.title} (${p.id}) produced in one step: ${p.status}.`, p.sections.filter((s) => s.status !== 'pass').map((s) => `${s.title}: ${s.note}`));
      }, 'ap'); } },
        h('div', { class: 'fields' },
          h('div', { class: 'field' }, h('label', { for: 'ap-start' }, 'Period start'), h('input', { id: 'ap-start', type: 'date', value: state.apStart, onInput: (e) => { state.apStart = e.target.value; } })),
          h('div', { class: 'field' }, h('label', { for: 'ap-end' }, 'Period end'), h('input', { id: 'ap-end', type: 'date', value: state.apEnd, onInput: (e) => { state.apEnd = e.target.value; } }))),
        h('div', { class: 'actions' }, h('button', { type: 'submit' }, 'Produce audit pack'))),
      pack ? [
        h('dl', { class: 'kv' }, h('dt', {}, 'Pack'), h('dd', {}, `${pack.title} · ${pack.status}`), h('dt', {}, 'Produced'), h('dd', {}, `${when(pack.generatedAt)} by ${pack.generatedBy.name} (${pack.generatedBy.role})`), h('dt', {}, 'SHA-256'), h('dd', { class: 'mono' }, pack.digest)),
        table('Audit pack sections', ['Section', 'Result', 'Detail'], pack.sections.map((s) => h('tr', {}, td(s.title), td(badge(s.status, PACK_TONE[s.status])), td(s.note)))),
        table('Change register (from the pack)', ['When', 'User', 'Record', 'Change'], [...(pack.sections.find((s) => s.id === 'changes')?.rows ?? [])].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 12).map((r) => h('tr', {}, td(when(r.at)), td(r.user), td(`${r.recordType} ${r.recordId ?? ''}`), td(r.summary)))),
      ] : null));
}

// ---------- STORY-012: Training Portal ----------
function guideView(g) {
  return h('section', { class: 'panel', 'aria-labelledby': 'guide-h' },
    h('h2', { id: 'guide-h', tabindex: '-1' }, g.title),
    h('p', { class: 'small muted' }, g.note),
    g.course ? h('p', {}, `Course: ${g.course.title} (${g.course.minutes} minutes, knowledge check pass mark ${PASS_MARK} of 4).`) : null,
    h('div', { class: 'grid' },
      h('div', {}, h('h3', {}, 'What this role can do'), h('ul', {}, g.can.map((x) => h('li', {}, x)))),
      h('div', {}, h('h3', {}, 'What this role cannot do'), h('p', { class: 'small muted' }, 'Refused, and the refusal is logged.'), h('ul', {}, g.cannot.map((x) => h('li', {}, x))))),
    h('h3', {}, 'Your screens'),
    h('div', { class: 'cards' }, g.screens.map((s) => h('div', { class: 'card' },
      h('h3', {}, h('a', { href: `#${s.id}` }, s.label), s.readOnly ? badge('view only', 'info') : null),
      h('p', { class: 'small' }, s.use),
      h('ol', { class: 'small' }, s.steps.map((x) => h('li', {}, x)))))));
}
function trainingScreen() {
  const me = people().find((p) => p.id === state.actor);
  const isTrainer = canDo(ctx, state.actor, 'training.conduct');
  const sessions = store.read('trainingSessions').reverse();
  const records = store.read('trainingRecords').reverse();
  const checks = store.read('knowledgeChecks');
  const myChecks = sessions.filter((s) => s.status === 'conducted' && s.attended.includes(state.actor) && !checks.some((k) => k.sessionId === s.id && k.personId === state.actor));
  const roles = [...new Set(COURSES.flatMap((c) => c.audience))];
  const openGuide = (role) => act('training', () => { state.trGuide = requestGuide(ctx, state.actor, role ? { role } : {}); flash('training', 'ok', `Opened ${state.trGuide.title}.`); });

  const scheduleForm = isTrainer ? h('form', { 'aria-labelledby': 'tr-sched-h', onSubmit: (e) => { e.preventDefault(); act('training', () => {
    const s = scheduleSession(ctx, state.actor, state.trForm);
    state.trForm = { ...fresh().trForm };
    flash('training', 'ok', `Session ${s.id} scheduled: "${s.courseTitle}" on ${day(s.date)} for ${s.participants.length} participant(s).`);
  }, 'trForm'); } },
    h('h2', { id: 'tr-sched-h' }, 'Schedule a session'),
    h('div', { class: 'fields' },
      h('div', { class: 'field' }, h('label', { for: 'tr-course' }, 'Course'), h('select', { id: 'tr-course', onChange: (e) => { state.trForm.courseId = e.target.value; state.trForm.participants = []; render(); } }, COURSES.map((c) => h('option', { value: c.id, selected: state.trForm.courseId === c.id ? true : null }, `${c.title} (${c.audience.join(', ')})`)))),
      h('div', { class: 'field' }, h('label', { for: 'tr-date' }, 'Date'), h('input', { id: 'tr-date', type: 'date', value: state.trForm.date, onInput: (e) => { state.trForm.date = e.target.value; } }))),
    h('fieldset', { class: 'checks' }, h('legend', {}, 'Participants'),
      people().map((p) => h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: state.trForm.participants.includes(p.id), onChange: (e) => { state.trForm.participants = e.target.checked ? [...state.trForm.participants, p.id] : state.trForm.participants.filter((x) => x !== p.id); } }), `${p.display_name} — ${p.role}${p.active ? '' : ' (deactivated)'}`))),
    h('div', { class: 'actions' }, h('button', { type: 'submit' }, 'Schedule session'))) : null;

  const sessionRow = (s) => {
    const out = sessionOutcome(ctx, s);
    const controls = [];
    if (isTrainer && s.status === 'scheduled') {
      state.trAttend[s.id] ??= [...s.participants];
      controls.push(
        h('div', { class: 'checks' }, out.map((o) => h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: state.trAttend[s.id].includes(o.personId), onChange: (e) => { state.trAttend[s.id] = e.target.checked ? [...state.trAttend[s.id], o.personId] : state.trAttend[s.id].filter((x) => x !== o.personId); } }), `${o.name} attended`))),
        h('button', { type: 'button', 'aria-label': `Record attendance for session ${s.id}`, onClick: () => act('training', () => { const r = conductSession(ctx, state.actor, { sessionId: s.id, attended: state.trAttend[s.id] }); flash('training', r.absent.length ? 'warn' : 'ok', `Session ${s.id} conducted: ${r.session.attended.length} attended${r.absent.length ? `, ${r.absent.length} absent and listed for follow-up` : ''}. Attendees can now take the knowledge check.`); }) }, 'Record attendance'),
        h('div', { class: 'field' }, h('label', { for: `tr-why-${s.id}` }, 'Cancellation reason'), h('input', { id: `tr-why-${s.id}`, value: state.trCancel[s.id] ?? '', onInput: (e) => { state.trCancel[s.id] = e.target.value; } })),
        h('button', { type: 'button', class: 'secondary', 'aria-label': `Cancel session ${s.id}`, onClick: () => act('training', () => { const r = cancelSession(ctx, state.actor, { sessionId: s.id, reason: state.trCancel[s.id] }); flash('training', 'warn', `Session ${s.id} cancelled. ${r.notified} participant(s) notified in the app.`); }) }, 'Cancel session'));
    }
    return h('tr', {}, td(s.id), td(s.courseTitle), td(day(s.date)), td(badge(s.status, s.status === 'cancelled' ? 'alert' : s.status === 'conducted' ? 'ok' : 'info')),
      td(h('ul', { class: 'small plain' }, out.map((o) => h('li', {}, `${o.name}: ${o.outcome}${o.score ? ` (${o.score})` : ''}`)))),
      td(controls.length ? h('div', { class: 'stack-sm' }, controls) : s.cancelReason ? h('span', { class: 'small' }, `Cancelled: ${s.cancelReason}`) : ''));
  };

  const checkPanels = myChecks.map((s) => {
    const qs = courseQuestions(s.courseId);
    state.trAnswers[s.id] ??= {};
    return h('section', { class: 'panel' },
      h('form', { 'aria-labelledby': `kc-h-${s.id}`, onSubmit: (e) => { e.preventDefault(); act('training', () => { const k = submitKnowledgeCheck(ctx, state.actor, { sessionId: s.id, answers: state.trAnswers[s.id] }); flash('training', k.passed ? 'ok' : 'warn', `Knowledge check for "${s.courseTitle}": ${k.score}/${k.of}. ${k.passed ? 'Passed: recorded as understanding system usage, and your training record is written.' : 'Not passed: a follow-up session will be arranged.'}`); }); } },
        h('h2', { id: `kc-h-${s.id}` }, `Knowledge check — ${s.courseTitle}`),
        h('p', { class: 'small muted' }, `${qs.length} questions; pass mark ${PASS_MARK} of ${qs.length}.`),
        qs.map((q, qi) => h('fieldset', { class: 'question' }, h('legend', {}, `${qi + 1}. ${q.text}`),
          q.options.map((o, oi) => h('label', { class: 'check' }, h('input', { type: 'radio', name: `${s.id}-${q.id}`, value: String(oi), checked: state.trAnswers[s.id][q.id] === String(oi), onChange: () => { state.trAnswers[s.id][q.id] = String(oi); } }), o)))),
        h('div', { class: 'actions' }, h('button', { type: 'submit' }, 'Submit knowledge check'))));
  });

  return h('div', {},
    h('h1', {}, 'Training Portal'),
    h('p', { class: 'lede' }, 'Role-tailored training and documentation for TxDOT users. Each course ends with a short knowledge check: a pass is the evidence a participant understands how to use the system. Guides are generated from the same permission table the system enforces. Courses and guides are working in the demo; session dates, attendees and delivery format are proposed, for TxDOT to agree. The demo has no training-coordinator role, so administrators act as trainers.'),
    flashBox('training'),
    h('section', { class: 'panel' },
      h('h2', {}, 'Documentation'),
      h('div', { class: 'actions' },
        h('button', { type: 'button', onClick: () => openGuide(null) }, me ? `Open my guide (${me.role})` : 'Open my guide'),
        h('div', { class: 'field' }, h('label', { for: 'tr-guide-role' }, 'Another role'), h('select', { id: 'tr-guide-role', onChange: (e) => { state.trGuideRole = e.target.value; } }, [['', 'choose a role'], ...roles.map((r) => [r, r])].map(([v, t]) => h('option', { value: v, selected: state.trGuideRole === v ? true : null }, t)))),
        h('button', { type: 'button', class: 'secondary', onClick: () => openGuide(state.trGuideRole || 'administrator') }, 'Open that role\'s guide')),
      h('p', { class: 'small muted' }, 'Trainers can open any role\'s guide; everyone else opens their own. The same guides are in the repo as docs/training/guide-*.md.')),
    state.trGuide ? guideView(state.trGuide) : null,
    ...checkPanels,
    h('section', { class: 'panel' }, table('Training sessions', ['Session', 'Course', 'Date', 'Status', 'Participants and outcome', ''],
      sessions.length ? sessions.map(sessionRow) : [h('tr', {}, h('td', { colspan: '6', class: 'empty' }, 'No sessions yet.'))])),
    scheduleForm ? h('section', { class: 'panel' }, scheduleForm) : null,
    h('section', { class: 'panel' }, table('Training records', ['Person', 'Course', 'Completed'],
      records.map((r) => h('tr', {}, td(personName(r.personId)), td(r.course), td(r.completedOn ? day(r.completedOn) : 'Not completed'))))));
}

// ---------- STORY-010: Debt Lifecycle Dashboard ----------
/** An input bound to one of the lifecycle form objects in state (state[group][name]). */
function lcField(group, name, label, { type = 'text', options = null, hint = null, inputmode = null } = {}) {
  const id = `${group}-${name}`;
  const invalid = state.invalid[group]?.has(name) ? 'true' : null;
  const onInput = (e) => { state[group][name] = e.target.value; };
  const control = options
    ? h('select', { id, name, 'aria-invalid': invalid, onChange: onInput }, options.map(([v, t]) => h('option', { value: v, selected: state[group][name] === v ? true : null }, t)))
    : h('input', { id, name, type, inputmode, value: state[group][name], 'aria-invalid': invalid, 'aria-describedby': hint ? `${id}-hint` : null, onInput });
  return h('div', { class: 'field' }, h('label', { for: id }, label), control, hint ? h('span', { class: 'hint', id: `${id}-hint` }, hint) : null);
}
const LC_TONE = { draft: 'info', active: 'ok', 'paid off': 'low', closed: 'not-applicable', tracked: 'ok', 'needs attention': 'medium', 'tracking failed': 'failed' };
function lifecycleScreen() {
  const intro = h('p', { class: 'lede' }, 'Every debt from planned issuance to close: record an issuance and its repayment schedule is generated, schedule further repayments (never more principal than is still owed), and move a debt to paid off and closed only when its record supports it. Each lifecycle event is written together with its audit entries; refused and rejected attempts are audited too. Working in the demo on sample data.');
  if (!canDo(ctx, state.actor, 'lifecycle.view')) {
    return h('div', {},
      h('h1', {}, 'Debt Lifecycle Dashboard'), intro, flashBox('lifecycle'),
      h('section', { class: 'panel panel--warn' },
        h('h2', {}, 'Lifecycle records are not shown for this account'),
        h('p', {}, `${personName(state.actor)}'s role does not hold lifecycle access. Debt managers, finance analysts, disclosure officers, risk reviewers, auditors and administrators can view lifecycles; debt managers and administrators can change them.`),
        h('div', { class: 'actions' }, h('button', { type: 'button', class: 'secondary', onClick: () => act('lifecycle', () => { lifecycleBoard(ctx, state.actor); }) }, 'Request the lifecycle board'))));
  }
  const board = lifecycleBoard(ctx, state.actor);
  const canManage = canDo(ctx, state.actor, 'lifecycle.manage');
  const sel = board.rows.some((r) => r.debtId === state.lcSelected) ? getLifecycle(ctx, state.actor, state.lcSelected) : null;
  const debt = sel ? store.get('debts', sel.debtId) : null;
  const total = round2(board.rows.reduce((t, r) => t + (r.position?.outstanding ?? 0), 0));
  const choose = (id) => { state.lcSelected = id; state.flash.lifecycle = null; state.lcStage = { to: '', reason: '' }; render(); document.getElementById('lc-sel-h')?.focus(); };

  const issueForm = sel?.canIssue ? h('form', { 'aria-labelledby': 'lc-issue-h', onSubmit: (e) => { e.preventDefault(); act('lifecycle', () => {
    const { debt: d, event } = recordIssuance(ctx, state.actor, { debtId: sel.debtId, ...state.lcIssue });
    state.lcIssue = fresh().lcIssue;
    flash('lifecycle', 'ok', `${d.name} issued and now active (${event.id}). ${d.schedule.length} repayments generated, first due ${day(d.schedule[0].dueDate)}.`);
  }, 'lcIssue'); } },
    h('h3', { id: 'lc-issue-h' }, 'Record the issuance'),
    h('p', { class: 'small muted' }, `Blank fields keep the plan's values (${money(debt.originalAmount)}, ${day(debt.issueDate)} to ${day(debt.maturityDate)}).`),
    h('div', { class: 'fields' },
      lcField('lcIssue', 'interestRate', 'Coupon rate (%)', { inputmode: 'decimal', hint: debt.interestRate == null ? 'Not set on the plan yet' : `Plan: ${debt.interestRate}%` }),
      lcField('lcIssue', 'frequency', 'Repayments', { options: Object.keys(FREQUENCIES).map((f) => [f, f]) }),
      lcField('lcIssue', 'parAmount', 'Par amount (USD)', { inputmode: 'decimal' }),
      lcField('lcIssue', 'issueDate', 'Issue date', { type: 'date' }),
      lcField('lcIssue', 'maturityDate', 'Final maturity', { type: 'date' })),
    h('div', { class: 'actions' }, h('button', { type: 'submit' }, 'Record issuance and generate schedule'))) : null;

  const repayForm = sel?.stage === 'active' ? h('form', { 'aria-labelledby': 'lc-repay-h', onSubmit: (e) => { e.preventDefault(); act('lifecycle', () => {
    const r = scheduleRepayment(ctx, state.actor, { debtId: sel.debtId, ...state.lcRepay });
    state.lcRepay = fresh().lcRepay;
    flash('lifecycle', 'ok', `Repayment scheduled for ${day(r.line.dueDate)}: ${money(r.line.principalDue)} principal + ${money(r.line.interestDue)} interest. Unscheduled principal is now ${money(r.unscheduledPrincipal)}.`);
  }, 'lcRepay'); } },
    h('h3', { id: 'lc-repay-h' }, 'Schedule a repayment'),
    h('p', { class: 'small muted' }, `Unscheduled principal: ${money(sel.position.unscheduledPrincipal)} of ${money(sel.position.outstanding)} outstanding.`),
    h('div', { class: 'fields' },
      lcField('lcRepay', 'dueDate', 'Due date', { type: 'date' }),
      lcField('lcRepay', 'principalDue', 'Principal (USD)', { inputmode: 'decimal' }),
      lcField('lcRepay', 'interestDue', 'Interest (USD)', { inputmode: 'decimal' })),
    h('div', { class: 'actions' }, h('button', { type: 'submit' }, 'Schedule repayment'))) : null;

  const stageForm = sel?.nextStages.length ? h('form', { 'aria-labelledby': 'lc-stage-h', onSubmit: (e) => { e.preventDefault(); act('lifecycle', () => {
    const r = advanceStage(ctx, state.actor, { debtId: sel.debtId, to: state.lcStage.to || sel.nextStages[0], reason: state.lcStage.reason });
    state.lcStage = { to: '', reason: '' };
    flash('lifecycle', 'ok', `${r.debt.name} moved to ${r.debt.status} (${r.event.id}).`);
  }, 'lcStage'); } },
    h('h3', { id: 'lc-stage-h' }, 'Move to the next stage'),
    h('div', { class: 'fields' },
      lcField('lcStage', 'to', 'New stage', { options: sel.nextStages.map((s) => [s, s]) }),
      lcField('lcStage', 'reason', 'Reason (kept in the audit history)')),
    h('div', { class: 'actions' }, h('button', { type: 'submit', class: 'secondary' }, 'Change stage'))) : null;

  const newForm = h('form', { 'aria-labelledby': 'lc-new-h', onSubmit: (e) => { e.preventDefault(); act('lifecycle', () => {
    const { debt: d } = recordIssuance(ctx, state.actor, state.lcNew);
    state.lcNew = fresh().lcNew;
    state.lcSelected = d.id;
    flash('lifecycle', 'ok', `New issuance ${d.name} recorded as ${d.id}: active, ${d.schedule.length} repayments generated.`);
  }, 'lcNew'); } },
    h('h2', { id: 'lc-new-h' }, 'Record a new issuance'),
    h('div', { class: 'fields' },
      lcField('lcNew', 'name', 'Debt name'),
      lcField('lcNew', 'debtType', 'Type', { options: DEBT_TYPES.map((t) => [t, t]) }),
      lcField('lcNew', 'parAmount', 'Par amount (USD)', { inputmode: 'decimal' }),
      lcField('lcNew', 'interestRate', 'Coupon rate (%)', { inputmode: 'decimal' }),
      lcField('lcNew', 'issueDate', 'Issue date', { type: 'date' }),
      lcField('lcNew', 'maturityDate', 'Final maturity', { type: 'date' }),
      lcField('lcNew', 'frequency', 'Repayments', { options: Object.keys(FREQUENCIES).map((f) => [f, f]) }),
      lcField('lcNew', 'owner', 'Owner', { options: people().filter((p) => p.active).map((p) => [p.id, p.display_name]) })),
    h('div', { class: 'actions' }, h('button', { type: 'submit' }, 'Record issuance')));

  return h('div', {},
    h('h1', {}, 'Debt Lifecycle Dashboard'),
    intro,
    h('div', { class: 'kpis' },
      ...LIFECYCLE_STAGES.map((s) => kpi(s, String(board.byStage[s]), s === 'active' ? `${moneyM(total)} outstanding` : null)),
      kpi('Needs attention', String(board.attention), board.attention ? 'see the tracking column' : 'every lifecycle tracked')),
    canManage ? null : h('p', { class: 'msg msg--info' }, `Read-only: ${personName(state.actor)} can view lifecycles; only debt managers and administrators can change them.`),
    flashBox('lifecycle'),
    h('section', { class: 'panel' }, table(`Lifecycle board as of ${day(board.asOf)}`, ['Debt', 'Stage', 'Outstanding', 'Unscheduled principal', 'Next repayment', 'Tracking', ''],
      board.rows.map((r) => h('tr', { 'aria-selected': r.debtId === state.lcSelected ? 'true' : null },
        td(r.name), td(badge(r.stage, LC_TONE[r.stage] ?? 'info')),
        td(money(r.position?.outstanding), 'num'), td(money(r.position?.unscheduledPrincipal), 'num'),
        td(r.position?.nextDue ? `${day(r.position.nextDue.dueDate)} · ${money(round2(r.position.nextDue.principalDue + r.position.nextDue.interestDue))}` : '—'),
        td([badge(r.status, LC_TONE[r.status]), r.issues.length ? h('ul', { class: 'small' }, r.issues.map((i) => h('li', {}, i))) : null]),
        td(h('button', { type: 'button', class: 'link', 'aria-label': `Open lifecycle of ${r.name}`, onClick: () => choose(r.debtId) }, 'Open')))),
      { numeric: [2, 3] })),
    sel ? h('section', { class: 'panel', 'aria-labelledby': 'lc-sel-h' },
      h('h2', { id: 'lc-sel-h', tabindex: '-1' }, `Lifecycle — ${sel.name}`),
      h('dl', { class: 'kv' },
        h('dt', {}, 'Stage'), h('dd', {}, badge(sel.stage, LC_TONE[sel.stage]), sel.nextStages.length ? ` · next: ${sel.nextStages.join(', ')}` : sel.canIssue ? ' · next: record the issuance' : ' · final stage'),
        h('dt', {}, 'Term'), h('dd', {}, `${day(debt.issueDate)} to ${day(debt.maturityDate)}`),
        h('dt', {}, 'Outstanding'), h('dd', {}, `${money(sel.position.outstanding)} · scheduled and unpaid ${money(sel.position.unpaidPrincipal)} · unscheduled ${money(sel.position.unscheduledPrincipal)}`),
        h('dt', {}, 'Repayments'), h('dd', {}, `${sel.position.linesPaid} paid, ${sel.position.linesUnpaid} to come${sel.position.nextDue ? `; next ${day(sel.position.nextDue.dueDate)}` : ''}`),
        h('dt', {}, 'Tracking'), h('dd', {}, badge(sel.status, LC_TONE[sel.status]), sel.issues.length ? h('ul', { class: 'small' }, sel.issues.map((i) => h('li', {}, i))) : ' no problems found')),
      canManage ? h('div', { class: 'grid lc-forms' }, ...[issueForm, repayForm, stageForm].filter(Boolean).map((f) => h('div', {}, f))) : null,
      table('Lifecycle timeline (lifecycle events and audited changes)', ['When', 'Source', 'Event', 'Detail'],
        [...sel.timeline].reverse().slice(0, 14).map((t) => h('tr', {}, td(t.at ? when(t.at) : 'before tracking'), td(badge(t.source, t.source === 'lifecycle' ? 'ok' : 'info')), td(t.kind), td(`${t.summary}${t.auditId ? ` (audit ${t.auditId})` : ''}`)))))
      : null,
    canManage ? h('section', { class: 'panel' }, newForm) : null);
}

// ---------- STORY-006: Security events (the security work runs headless; this screen monitors it) ----------
function securityScreen() {
  const events = securityEvents(ctx);
  const locks = store.read('lockouts').filter((l) => !l.clearedAt);
  const r = state.secResult;
  const w = state.secWire;
  const transmit = (mode) => act('security', async () => {
    const debt = store.get('debts', 'do101');
    const payload = { id: debt.id, name: debt.name, outstandingBalance: debt.outstandingBalance, maturityDate: debt.maturityDate };
    const useChannel = mode === 'broken' ? await createSecureChannel({ name: 'TxDOT ledger link', broken: true }) : channel;
    const receiver = createSecureReceiver(channel ?? useChannel);
    state.secWire = null;
    const out = await secureTransmit(ctx, state.actor, useChannel, payload, (env) => receiver.receive(mode === 'tamper' ? tamper(env) : env), { destination: 'TxDOT ledger (simulated receiver)' });
    state.secWire = { envelope: out.envelope, sha: out.ciphertextSha256, plain: JSON.stringify(payload), matches: JSON.stringify(receiver.received[0]) === JSON.stringify(payload) };
    flash('security', 'ok', `Sent encrypted with ${out.envelope.alg}. The far end decrypted it and the content matches. Logged as a security event.`);
  });
  return h('div', {},
    h('h1', {}, 'Security events'),
    h('p', { class: 'lede' }, 'Security protocols run headless behind every screen: role-based data access with field masking, account lockout after repeated refusals, and AES-GCM-256 encryption (WebCrypto) on every transmission. This screen monitors them and lets you try each one. Working in the demo, not in production, and not certified against any standard.'),
    h('div', { class: 'kpis' },
      kpi('Security events', String(events.length), 'Granted, refused, sent, alerts'),
      kpi('Refused requests', String(events.filter((e) => e.outcome === 'refused').length), 'Nothing shown on any of them'),
      kpi('Breach alerts', String(events.filter((e) => e.outcome === 'alert').length), `${locks.length} account(s) locked now`),
      kpi('Transmission', channel ? CIPHER : 'unavailable', channel ? `Session key ${channel.keyId} (never stored)` : channelError)),
    flashBox('security'),
    h('div', { class: 'grid' },
      h('section', { class: 'panel' },
        h('h2', {}, 'Request a record'),
        h('p', { class: 'small muted' }, `Runs as ${personName(state.actor)}. Unauthorized requests are denied and logged; three inside 15 minutes lock the account.`),
        h('form', { onSubmit: (e) => { e.preventDefault(); act('security', () => { state.secResult = null; const out = requestDataAccess(ctx, state.actor, { collection: state.secCollection, id: state.secId.trim() }); state.secResult = out; flash('security', 'ok', `Access granted${out.masked.length ? ` with ${out.masked.join(', ')} masked` : ''}. Logged as a security event.`); }); } },
          h('div', { class: 'fields' },
            h('div', { class: 'field' }, h('label', { for: 'sec-col' }, 'Collection'), h('select', { id: 'sec-col', onChange: (e) => { state.secCollection = e.target.value; } }, Object.entries(DATA_POLICY).map(([k, p]) => h('option', { value: k, selected: state.secCollection === k ? true : null }, p.label)))),
            h('div', { class: 'field' }, h('label', { for: 'sec-id' }, 'Record id'), h('input', { id: 'sec-id', value: state.secId, onInput: (e) => { state.secId = e.target.value; } }))),
          h('div', { class: 'actions' }, h('button', { type: 'submit' }, 'Request record'))),
        r ? h('pre', { 'aria-label': 'Record returned' }, JSON.stringify(r.record, null, 1).slice(0, 900)) : null),
      h('section', { class: 'panel' },
        h('h2', {}, 'Encrypted transmission'),
        h('p', { class: 'small muted' }, 'Sends the Series 2019 debt record to a simulated receiver over the session channel. The log keeps the ciphertext hash, never the data.'),
        h('div', { class: 'actions' },
          h('button', { type: 'button', disabled: !channel, onClick: () => transmit('ok') }, 'Send encrypted'),
          h('button', { type: 'button', class: 'secondary', disabled: !channel, onClick: () => transmit('tamper') }, 'Simulate tampering in transit'),
          h('button', { type: 'button', class: 'secondary', onClick: () => transmit('broken') }, 'Simulate an encryption failure')),
        w ? h('dl', { class: 'small kv' },
          h('dt', {}, 'Algorithm'), h('dd', {}, `${w.envelope.alg}, key ${w.envelope.keyId}`),
          h('dt', {}, 'IV'), h('dd', {}, w.envelope.iv),
          h('dt', {}, 'On the wire'), h('dd', { class: 'mono' }, `${w.envelope.ct.slice(0, 72)}…`),
          h('dt', {}, 'Ciphertext SHA-256'), h('dd', { class: 'mono' }, w.sha),
          h('dt', {}, 'Plaintext on the wire?'), h('dd', {}, w.envelope.ct.includes(w.plain) ? 'YES' : 'No'),
          h('dt', {}, 'Decrypted at the far end'), h('dd', {}, w.matches ? 'Matches what was sent' : 'Does not match')) : null)),
    locks.length ? h('section', { class: 'panel' }, table('Locked accounts (possible breach)', ['Account', 'Locked', 'Why', ''],
      locks.map((l) => h('tr', {}, td(`${personName(l.id)} (${l.id})`), td(when(l.lockedAt)), td(l.reason), td(h('button', { type: 'button', class: 'secondary', onClick: () => act('security', () => { clearLockout(ctx, state.actor, l.id); flash('security', 'ok', `Lockout on ${personName(l.id)} cleared. Logged.`); }) }, 'Clear lockout')))))) : null,
    h('section', { class: 'panel' }, table(`Security event log (${events.length}, newest first)`, ['When', 'Who', 'Action', 'Outcome', 'What happened'],
      events.slice(0, 40).map((e) => h('tr', {}, td(when(e.at)), td(h('span', {}, e.actorName, h('br'), h('span', { class: 'muted small' }, e.actorId ?? ''))), td(e.action), td(badge(e.outcome)), td(e.summary))))));
}

// ---------- STORY-007: Compliance Dashboard ----------
const CHECK_TONE = { pass: 'ok', finding: 'medium', 'data-missing': 'high', failed: 'failed' };
const REPORT_TONE = { compliant: 'ok', findings: 'medium', 'data-missing': 'high', incomplete: 'failed' };
function complianceScreen() {
  const reports = store.read('complianceReports');
  const r = reports.find((x) => x.id === state.lastCompliance) ?? reports.at(-1) ?? null;
  return h('div', {},
    h('h1', {}, 'Compliance Dashboard'),
    h('p', { class: 'lede' }, 'Conduct an audit of a period: the system checks the audit trail, disclosures, human review of AI-assisted results, access control, encryption and integration, and produces a compliance report. Missing audit data is flagged, not hidden. Auditors and administrators only. Working in the demo, not in production.'),
    h('section', { class: 'panel' },
      h('form', { onSubmit: (e) => { e.preventDefault(); act('compliance', async () => { state.digestCheck = null; const rep = await generateComplianceReport(ctx, state.actor, { periodStart: state.compStart, periodEnd: state.compEnd }); state.lastCompliance = rep.id; flash('compliance', rep.status === 'compliant' ? 'ok' : rep.status === 'findings' ? 'warn' : 'bad', `Compliance report ${rep.id} generated by ${rep.generatedBy.name} (${rep.generatedBy.id}): ${rep.status}.${rep.flags.length ? ` ${rep.flags.length} missing-audit-data flag(s):` : ''}`, rep.flags.length ? rep.flags : null); }, 'comp'); } },
        h('div', { class: 'fields' },
          h('div', { class: 'field' }, h('label', { for: 'comp-start' }, 'Period start'), h('input', { id: 'comp-start', type: 'date', value: state.compStart, onInput: (e) => { state.compStart = e.target.value; } })),
          h('div', { class: 'field' }, h('label', { for: 'comp-end' }, 'Period end'), h('input', { id: 'comp-end', type: 'date', value: state.compEnd, onInput: (e) => { state.compEnd = e.target.value; } }))),
        h('div', { class: 'actions' },
          h('button', { type: 'submit' }, 'Conduct audit'),
          h('button', { type: 'button', class: 'secondary', title: 'Writes straight to the data store, skipping the audit trail, so you can see the check catch it', onClick: () => act('compliance', () => {
            const d = store.get('debts', 'do103');
            store.write([{ collection: 'debts', record: { ...d, outstandingBalance: round2(d.outstandingBalance - 1000000), version: d.version + 1, updatedAt: new Date().toISOString() } }]);
            flash('compliance', 'warn', 'Test only: changed debt do103 directly in the data store with no audit entry. Conduct the audit to see it flagged.');
          }) }, 'Simulate an unaudited change (test)')))),
    flashBox('compliance'),
    r ? h('section', { class: 'panel' },
      h('h2', {}, r.title, ' ', badge(r.status, REPORT_TONE[r.status])),
      h('p', { class: 'muted small' }, `Generated ${when(r.generatedAt)} by ${r.generatedBy.name} (${r.generatedBy.role}, ${r.generatedBy.id}) · ${r.entriesReviewed} audit entries reviewed`),
      h('p', { class: 'small' }, 'Audit digest (SHA-256 of the entries reviewed): ', h('span', { class: 'mono' }, r.auditDigest), ' ',
        h('button', { type: 'button', class: 'link', onClick: () => act('compliance', async () => { state.digestCheck = { id: r.id, ok: await verifyComplianceDigest(ctx, r) }; flash('compliance', state.digestCheck.ok ? 'ok' : 'bad', state.digestCheck.ok ? 'Digest verified: the audit entries this report reviewed are unchanged.' : 'Digest does NOT match: the audit entries for this period differ from what the report reviewed.'); }) }, 'Verify digest')),
      r.flags.length ? h('div', { class: 'msg msg--bad', role: 'alert' }, h('strong', {}, `Missing audit data — ${r.flags.length} flag(s)`), h('ul', {}, r.flags.map((f) => h('li', {}, f)))) : null,
      table('Checks', ['Check', 'Result', 'Detail'],
        r.checks.map((c) => h('tr', {}, td(c.label), td(badge(c.status, CHECK_TONE[c.status])), td(h('span', {}, c.detail, c.items.length && c.status !== 'data-missing' ? h('ul', { class: 'small' }, c.items.slice(0, 6).map((x) => h('li', {}, x))) : null)))))) : h('section', { class: 'panel' }, h('p', { class: 'empty' }, 'Conduct an audit to see the compliance report.')),
    h('section', { class: 'panel' }, table('Compliance report log (timestamp and user id of every report)', ['When', 'User id', 'Name', 'Period', 'Result'],
      [...reports].reverse().slice(0, 10).map((x) => h('tr', {}, td(when(x.generatedAt)), td(x.generatedBy.id), td(x.generatedBy.name), td(`${day(x.periodStart)} – ${day(x.periodEnd)}`), td(badge(x.status, REPORT_TONE[x.status])))))));
}

// ---------- Audit log ----------
function auditScreen() {
  const all = auditLog(ctx);
  const types = [...new Set(all.map((e) => e.recordType))].sort();
  const rows = all.filter((e) => (!state.auditType || e.recordType === state.auditType) && (!state.auditOutcome || e.outcome === state.auditOutcome));
  const detail = (e) => (e.before != null || e.after != null || e.details ? h('details', {}, h('summary', {}, 'Before / after'), h('pre', {}, JSON.stringify({ before: e.before, after: e.after, details: e.details }, null, 1))) : '');
  return h('div', {},
    h('h1', {}, 'Audit log'),
    h('p', { class: 'lede' }, 'Append-only. Every change, analysis, report, integration attempt, refusal and rejection, with who and when. Entries from the sample history in demo/demo-spec.json come first in time; everything you do here is added on top.'),
    h('section', { class: 'panel' },
      h('div', { class: 'fields', style: null },
        h('div', { class: 'field' }, h('label', { for: 'au-type' }, 'Record type'), h('select', { id: 'au-type', onChange: (e) => { state.auditType = e.target.value; render(); } }, [['', 'All'], ...types.map((t) => [t, t])].map(([v, t]) => h('option', { value: v, selected: state.auditType === v ? true : null }, t)))),
        h('div', { class: 'field' }, h('label', { for: 'au-outcome' }, 'Outcome'), h('select', { id: 'au-outcome', onChange: (e) => { state.auditOutcome = e.target.value; render(); } }, [['', 'All'], ['ok', 'ok'], ['refused', 'refused'], ['rejected', 'rejected'], ['failed', 'failed'], ['alert', 'alert']].map(([v, t]) => h('option', { value: v, selected: state.auditOutcome === v ? true : null }, t)))))),
    h('section', { class: 'panel' }, table(`${rows.length} of ${all.length} entries, newest first`, ['When', 'Who', 'Action', 'Record', 'Outcome', 'What happened'],
      rows.slice(0, 200).map((e) => h('tr', {}, td(when(e.at)), td(h('span', {}, e.actorName, h('br'), h('span', { class: 'muted small' }, `${e.actorId}${e.actorRole ? ` · ${e.actorRole}` : ''}`))), td(e.action), td(h('span', {}, e.recordType, h('br'), h('span', { class: 'muted small' }, e.recordId ?? ''))), td(badge(e.outcome)), td(h('span', {}, e.summary, detail(e))))))));
}

// ---------- shell ----------
const VIEWS = { docs: docsScreen, support: supportScreen, platform: platformScreen, disclosures: disclosuresScreen, accounting: accountingScreen, records: recordsScreen, training: trainingScreen, lifecycle: lifecycleScreen, debts: debtsScreen, analytics: analyticsScreen, reports: reportsScreen, advanced: advancedScreen, integration: integrationScreen, bonds: bondsScreen, forecasting: forecastingScreen, scoring: scoringScreen, security: securityScreen, compliance: complianceScreen, audit: auditScreen };
const route = () => (VIEWS[location.hash.slice(1)] ? location.hash.slice(1) : 'debts');

function render() {
  const id = route();
  const screen = SCREENS.find((s) => s.id === id);
  document.title = `${screen.label} · DebtBook workspace (sample data)`;
  let view;
  try {
    view = VIEWS[id]();
  } catch (err) {
    console.error(err);
    view = h('div', { class: 'msg msg--bad', role: 'alert' }, h('strong', {}, 'This screen could not be shown: '), err.message);
  }
  const actorOptions = [...people().map((p) => [p.id, `${p.display_name} — ${p.role}${p.active ? '' : ' (deactivated)'}`]), ...SYSTEM_ACTORS.map((a) => [a.id, a.display_name])];
  app.replaceChildren(
    h('header', { class: 'top' },
      h('div', { class: 'top__row' },
        h('div', { class: 'top__brand' }, h('span', { class: 'top__kicker' }, 'TxDOT Debt Book · Releases r0 and r2'), h('span', { class: 'top__name' }, 'Debt management workspace')),
        h('div', { class: 'top__tools' },
          h('label', { for: 'actor' }, 'Acting as'),
          h('select', { id: 'actor', onChange: (e) => { state.actor = e.target.value; render(); } }, actorOptions.map(([v, t]) => h('option', { value: v, selected: state.actor === v ? true : null }, t))),
          h('button', { type: 'button', class: 'secondary', onClick: async () => { if (!window.confirm('Reset the sample debt book? Your changes and the audit entries you added will be cleared.')) return; await seed(); state = fresh(); render(); } }, 'Reset sample data'),
          h('a', { href: '../index.html' }, 'Command Center'))),
      h('nav', { class: 'tabs', 'aria-label': 'Screens' }, SCREENS.map((s) => h('a', { href: `#${s.id}`, 'aria-current': s.id === id ? 'page' : null }, s.label)))),
    h('main', { id: 'main' }, view),
    h('footer', { class: 'foot' }, 'Domain core: app/core/*.mjs (runs in Node tests and this page). Tests: tests/r0-*.test.mjs and tests/r2-*.test.mjs. Data lives in this browser only (localStorage); nothing is sent anywhere.'));
  app.querySelector('main h1')?.setAttribute('tabindex', '-1');
  for (const bar of app.querySelectorAll('.bar > span[data-w]')) bar.style.width = `${Math.min(100, Number(bar.dataset.w))}%`;
  app.removeAttribute('aria-busy');
}

const app = document.getElementById('app');
window.addEventListener('hashchange', () => { render(); document.querySelector('main h1')?.focus?.(); });
try {
  if (store.isEmpty()) await seed();
  render();
} catch (err) {
  console.error(err);
  app.replaceChildren(h('p', { class: 'msg msg--bad', role: 'alert' }, `The workspace could not start: ${err.message}`));
  app.removeAttribute('aria-busy');
}
