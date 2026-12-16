import { readFileSync } from 'node:fs';
// What each DebtBook demo-prep video shows and says, step by step. record.mjs plays these on stage.html.
// Step kinds: card (title card), deck (+ slide), load (open a page of this site in the screen), say (one line:
// OBI presents, OGE is the co-host), ring (highlight a box: a CSS selector, "text:..." or "button:..."; null clears),
// pause (ms). On deck slides the studio spot-zooms on the box a line names; on loaded pages the plan rings explicitly.
// A ring waits for the next line and lands on the word that names its box (2026-12-15): at: 'phrase' picks the word,
// else the first word of the line that the box shows. Several rings before one line each land on their own word.
// Every fact comes from this repo (docs/REQUIREMENTS.md, demo/demo-spec.json, framework/PROJECT-FRAMEWORK.md).

const NARR = 'Narrated by OBI (male) with co-host Oge (female) in natural synthetic voices (Andrew and Ava). The demo is real, on made-up sample data.';
const SAMPLE = 'DebtBook is a demo on made-up sample data. Nothing is connected to TxDOT.';
const DECK1 = 'framework/recordings/01-project-introduction/presentation.html';
const DECK3 = 'framework/presentations/prep-3/index.html';

// A deck's slides as plan steps: show slide n, then each "OBI: ...||OGE: ..." line of its data-say-script.
function deckSteps(deck) {
  const html = readFileSync(new URL('../../../' + deck, import.meta.url), 'utf8');
  const dec = (x) => x.replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const scripts = [...html.matchAll(/<section class="slide"[^>]*data-say-script="([^"]*)"/g)].map((m) => dec(m[1]));
  return scripts.flatMap((sc, i) => [
    { deck, slide: i + 1 }, ...(i === 0 ? [{ card: null }] : []),
    ...sc.split('||').map((x) => x.trim()).filter(Boolean).map((x) => { const m = /^(OBI|OGE)\s*:\s*([\s\S]*)$/.exec(x); return { say: m[1], text: m[2] }; }),
    { pause: 2200 },
  ]);
}

export const plans = {
  'prep-1-project-introduction': {
    title: 'DebtBook · Project introduction',
    steps: [
      { card: { kicker: 'Project introduction · DebtBook', title: 'One system of record for TxDOT\'s debt', body: [SAMPLE, NARR] }, hold: 3000 },
      { deck: DECK1, slide: 1 },
      { card: null },
      { say: 'OBI', text: "I'm OBI. This is DebtBook, a debt management system for the Texas Department of Transportation. Everything you will see is a demo on made-up sample data. Nothing is connected to TxDOT." },
      { say: 'OGE', text: 'Who is it for?' },
      { say: 'OBI', text: 'A TxDOT debt manager. They keep every bond, its payment schedule and its disclosure filings in step. The solicitation asks for one system of record, with disclosure reminders and an audit history.' },
      { say: 'OGE', text: 'What does a missed filing cost them today?' },
      { say: 'OBI', text: "Not yet measured. The solicitation gives no figure, so I won't invent one. It is my first question for the contract manager." },
      { load: 'demo/index.html#case' },
      { ring: 'tr:has-text("Not filed")', at: 'Series 2020B' },
      { say: 'OBI', text: 'Here is what changes. One case file shows a debt with its payments, filings and forecast, and flags the Series 2020B event notice as overdue.' },
      { say: 'OGE', text: 'So does the AI decide?' },
      { ring: 'table:has(tr:has-text("Held for review"))', at: 'drafts the forecast' },
      { say: 'OBI', text: 'No. It drafts the forecast and the risk rating, and holds them. The debt manager accepts or overrides each one.' },
      { ring: null },
      { deck: DECK1, slide: 1 },
      { say: 'OGE', text: "What's next?" },
      { say: 'OBI', text: 'The proposal, due fifteen December. Then the first build story, creating and managing debt records. It is done when the portal verifies it from the repository, not before. Thank you.' },
      { card: { kicker: 'Project introduction', title: 'DebtBook · TxDOT debt management', body: [SAMPLE, NARR] }, hold: 1200 },
    ],
  },
  // ---------- PREP-2 · Working-system demo: a first, rough run-through (3 to 4 minutes) ----------
  // The portal asks for one take, start to finish: the problem, the one moment live, the guardrail. Everything on
  // screen is the real workspace (app/index.html) being clicked; the watch-back notes in docs/demo-prep/HAND-INS.md
  // list what this take gets wrong, and PREP-5 fixes it.
  'prep-2-working-system-demo': {
    title: 'DebtBook · Working-system demo (run-through)',
    steps: [
      { card: { kicker: 'PREP-2 · Working-system demo · first run-through', title: 'DebtBook, live: problem, moment, guardrail', body: [SAMPLE, NARR] }, hold: 4500 },
      { load: 'app/index.html#debts' },
      { card: null },
      { ring: 'p.banner', at: 'DebtBook demo' },
      { say: 'OBI', text: "I'm OBI, with Oge. This is a first run-through of the DebtBook demo, start to finish, in the real workspace. It is working in the demo, on made-up sample data." },
      { say: 'OGE', text: "What's the problem?" },
      { ring: 'main .kpis', at: 'six debt records' },
      { ring: 'main table', at: 'bonds' },
      { say: 'OBI', text: 'This sample debt book holds six debt records, about 2.28 billion dollars outstanding: bonds, notes and a loan, each with a payment schedule and disclosure filings.' },
      { ring: null },
      { say: 'OBI', text: 'The solicitation asks for one system of record with native continuing disclosure tracking, automated reminders and an audit history. What a missed filing costs TxDOT is not yet measured.' },
      { say: 'OGE', text: 'Who uses it?' },
      { ring: 'main .kpi:has-text("Acting as")', at: 'Elena Ruiz' },
      { say: 'OBI', text: "A debt manager like Elena Ruiz, who I'm acting as now, and a disclosure officer, who handles the filings." },
      { act: 'screen', hash: '#disclosures' },
      { ring: 'main table', at: 'filings list' },
      { ring: 'main p.lede', at: 'Reminders go out' },
      { say: 'OBI', text: 'The filings list shows every filing with its due date and its reminder stage. Reminders go out at thirty days, seven days, one day, and when overdue.' },
      { ring: 'tr:has-text("df103")', at: 'Series 2020B' },
      { say: 'OBI', text: 'Here is the moment. The Series 2020B event notice was due on the eighth of December, and it is overdue.' },
      { act: 'actor', label: 'Priya Nair — disclosure officer' },
      { ring: '#actor', at: 'Priya Nair' },
      { say: 'OBI', text: 'I switch to Priya Nair, the disclosure officer, and run the reminder job.' },
      { act: 'click', name: 'Run reminder job' },
      { ring: 'main .msg' },
      { say: 'OBI', text: 'Two reminders sent: the annual report due within thirty days, and the overdue event notice.' },
      { pause: 1200 },
      { say: 'OGE', text: 'Who gets them?' },
      { ring: 'main p.lede', at: 'Every active' },
      { say: 'OBI', text: 'Every active disclosure officer, as an in-app notice. The demo sends no email.' },
      { act: 'click', name: 'Open history of df103' },
      { ring: 'section[aria-labelledby="ds-hist-h"] table' },
      { say: 'OBI', text: "The filing's history now shows the reminder, with who and when." },
      { act: 'choose', sel: '#ds-kind', value: 'filed' },
      { act: 'fill', sel: '#ds-filedOn', value: '2026-12-10' },
      { act: 'fill', sel: '#ds-reference', value: 'SAMPLE-2020B-NOTICE-01', type: true },
      { ring: 'form[aria-labelledby="ds-ev-h"]' },
      { say: 'OBI', text: 'She logs it as filed, with the date and the filing reference.' },
      { act: 'click', name: 'Log event' },
      { ring: 'main .msg' },
      { say: 'OBI', text: 'Logged. The status is filed, and it is marked filed late, because it went in after the due date.' },
      { pause: 1500 },
      { say: 'OGE', text: 'And the guardrail?' },
      { act: 'screen', hash: '#forecasting' },
      { act: 'actor', label: 'Marcus Bell — finance analyst' },
      { act: 'click', name: 'Run forecasting' },
      { ring: 'main article.card', at: 'runs forecasting' },
      { say: 'OBI', text: 'Marcus Bell, a finance analyst, runs forecasting. Each forecast reconciles to the cent and is held for review.' },
      { act: 'click', name: 'Accept forecast for State Highway Fund Revenue Bonds, Series 2019' },
      { ring: 'main .msg', at: 'tries', spot: 'Refused' },
      { say: 'OBI', text: 'He tries to accept his own forecast. Refused: the person who ran a forecast cannot review it.' },
      { act: 'actor', label: 'Elena Ruiz — debt manager' },
      { act: 'click', name: 'Accept forecast for State Highway Fund Revenue Bonds, Series 2019' },
      { ring: 'main .msg' },
      { say: 'OBI', text: 'Elena Ruiz, the debt manager, reviews it and accepts it.' },
      { ring: 'main article.card:has-text("data gap")', at: 'data is missing' },
      { say: 'OGE', text: 'What if the data is missing?' },
      { say: 'OBI', text: 'Then there is no number. The planned Series 2027 bond has no interest rate, so the run raised an alert instead of a forecast.' },
      { act: 'screen', hash: '#audit' },
      { ring: 'main table', at: 'audit log', spot: 'audit log' },
      { say: 'OBI', text: 'And all of it is in the audit log: the acceptance, the refused self-review and the forecast runs, with who and when.' },
      { pause: 1200 },
      { say: 'OBI', text: 'The log is append-only. Entries are added, never edited.' },
      { say: 'OGE', text: "So that's it?" },
      { say: 'OBI', text: "That's the run-through. The problem, the moment, the guardrail. Thanks." },
      { ring: null },
      { card: { kicker: 'PREP-2 · first run-through', title: 'DebtBook · working in the demo', body: [SAMPLE, NARR] }, hold: 3500 },
    ],
  },

  // ---------- PREP-3 · AI visual presentation (about 5 minutes) ----------
  // The deck framework/presentations/prep-3/index.html is the single source: each slide's data-say-script is read here,
  // so the recording and the deck's own guided tour say the same words.
  'prep-3-ai-visual-presentation': {
    title: 'DebtBook · AI visual presentation',
    tourAudio: 'framework/presentations/prep-3/tour-audio', // the deck's own tour clips: same voice and pace as its guided tour
    deckCss: 'body{padding-block:6px!important}.stage{min-height:0!important;padding:18px 34px!important}.wrap>.foot{display:none!important}.wrap{gap:8px!important}',
    steps: [
      { card: { kicker: 'PREP-3 · AI visual presentation · DebtBook', title: 'A few slides that frame the demo', body: [SAMPLE, NARR] }, hold: 3000 },
      ...deckSteps(DECK3),
      { card: { kicker: 'PREP-3 · AI visual presentation', title: 'Next: the moment, shown live', body: [SAMPLE, NARR] }, hold: 1500 },
    ],
  },

  // ---------- PREP-5 · Final showcase (4 to 5 minutes) ----------
  // PREP-2 again, with its watch-back notes applied: who it is for in the first breath, plain words for every term,
  // a beat of silence after each result, the role refusal as well as the self-review refusal, the audit entries for
  // both refusals ringed, the AI stand-in named honestly, and a closing recap. The PREP-4 rehearsal with a real person
  // has not happened yet, so no rehearsal notes are applied.
  'prep-5-final-showcase': {
    title: 'DebtBook · Final showcase',
    steps: [
      { card: { kicker: 'PREP-5 · Final showcase · DebtBook', title: 'An overdue filing, caught and closed, with a person in charge', body: [SAMPLE, NARR] }, hold: 5000 },
      { load: 'app/index.html#debts' },
      { card: null },
      { say: 'OBI', text: "I'm OBI, with Oge. You have seen the pieces. Here it is once, end to end, in four minutes: DebtBook catches an overdue filing, and holds a forecast until a second person reviews it." },
      { ring: 'p.banner', at: 'working in the demo' },
      { say: 'OBI', text: 'Everything here is the real workspace, working in the demo, on made-up sample data. Nothing is connected to TxDOT.' },
      { say: 'OGE', text: 'Who is it for?' },
      { ring: 'main .kpis', at: 'six debts' },
      { say: 'OBI', text: "TxDOT's debt manager and disclosure officer. This sample book holds six debts, about 2.28 billion dollars outstanding." },
      { ring: 'main table' },
      { say: 'OBI', text: 'Each bond comes with filings TxDOT owes its bondholders: an annual report, and a notice when something important happens. These are called continuing disclosure filings.' },
      { say: 'OGE', text: 'And what goes wrong today?' },
      { say: 'OBI', text: 'A filing deadline can slip past. The solicitation asks for one system of record that tracks every filing, reminds people, and keeps an audit history.' },
      { say: 'OBI', text: 'A notice that goes in late has to be reported as late. We have no cost figure for that, and I will not invent one. What we can do is make sure it cannot slip by unseen.' },
      { act: 'screen', hash: '#disclosures' },
      { say: 'OGE', text: 'So show me the moment.' },
      { ring: 'main table', at: 'filings list' },
      { ring: 'tr:has-text("df103")', at: 'Series 2020B' },
      { say: 'OBI', text: 'This is the filings list. The Series 2020B event notice was due on the eighth of December. It has not been filed, so it shows as overdue, in red.' },
      { pause: 600 },
      { act: 'click', name: 'Run reminder job' },
      { ring: 'main .msg', at: 'roles', spot: 'Refused' },
      { say: 'OBI', text: 'First, a check on roles. Elena, the debt manager, tries to run the reminder job. Refused: her role may not, and the refusal is logged.' },
      { pause: 1000 },
      { act: 'actor', label: 'Priya Nair — disclosure officer' },
      { ring: '#actor', at: 'Priya Nair' },
      { say: 'OBI', text: 'Now I act as Priya Nair, the disclosure officer, the person whose job this is.' },
      { act: 'click', name: 'Run reminder job' },
      { ring: 'main .msg' },
      { say: 'OBI', text: 'The reminder job sends two reminders. One for an annual report due within thirty days, and one for the overdue notice.' },
      { ring: 'main button:has-text("Run reminder job")', at: 'press the button', spot: 'the button' },
      { say: 'OBI', text: 'In the demo I press the button so you can see it. The same job is built to run by itself on a schedule, as the system scheduler, and its runs are audited too.' },
      { pause: 900 },
      { say: 'OGE', text: 'Where does the reminder go?' },
      { ring: 'main p.lede', at: 'every active' },
      { say: 'OBI', text: 'To every active disclosure officer, inside the workspace. In the demo no email is sent.' },
      { act: 'click', name: 'Open history of df103' },
      { ring: 'section[aria-labelledby="ds-hist-h"] table' },
      { say: 'OBI', text: "Open the notice's history. The reminder is there, with who received it and when." },
      { pause: 800 },
      { act: 'choose', sel: '#ds-kind', value: 'filed' },
      { act: 'fill', sel: '#ds-filedOn', value: '2026-12-10' },
      { act: 'fill', sel: '#ds-reference', value: 'SAMPLE-2020B-NOTICE-01', type: true },
      { ring: 'form[aria-labelledby="ds-ev-h"]', at: 'records it here', spot: 'records it here' },
      { say: 'OBI', text: 'Priya files the notice, then records it here: filed, the date, and the filing reference.' },
      { act: 'click', name: 'Log event' },
      { ring: 'main .msg', at: 'Recorded.', spot: 'Recorded' },
      { say: 'OBI', text: 'Recorded. The notice is now filed, and the system marks it filed late, because the date is after the due date. It does not hide that.' },
      { pause: 900 },
      { ring: 'tr:has-text("df103")' },
      { say: 'OGE', text: 'That was the moment. Now the guardrail.' },
      { act: 'screen', hash: '#forecasting' },
      { act: 'actor', label: 'Marcus Bell — finance analyst' },
      { act: 'click', name: 'Run forecasting' },
      { ring: 'main article.card' },
      { say: 'OBI', text: 'Marcus Bell, a finance analyst, runs a debt service forecast. In this demo the forecast comes from a rules-based stand-in for AI, so we can show the control that would apply to a real model. No outside AI service is called.' },
      { say: 'OBI', text: 'Each forecast adds up exactly to the balance still owed, and each one is marked held for review. It is advice, not a decision.' },
      { act: 'click', name: 'Accept forecast for State Highway Fund Revenue Bonds, Series 2019' },
      { say: 'OGE', text: 'Can he just approve his own forecast?' },
      { ring: 'main .msg', at: 'tries.', spot: 'Refused' },
      { say: 'OBI', text: 'He tries. Refused: the person who ran a forecast cannot review it. A second person has to.' },
      { pause: 900 },
      { act: 'actor', label: 'Elena Ruiz — debt manager' },
      { act: 'click', name: 'Accept forecast for State Highway Fund Revenue Bonds, Series 2019' },
      { ring: 'main .msg' },
      { say: 'OBI', text: 'Elena, the debt manager, reviews it and accepts it. Only now can anyone rely on it.' },
      { act: 'screen', hash: '#audit' },
      { say: 'OGE', text: 'Is any of this written down?' },
      { ring: 'main tbody tr:has-text("rejected")', at: "Marcus's refused" },
      { say: 'OBI', text: "All of it. Here is Marcus's refused self-review in the audit log, with his name and the time." },
      { ring: 'main tbody tr:has-text("refused")', at: "Elena's refused" },
      { say: 'OBI', text: "And here is Elena's refused reminder run. Every change, refusal and review is kept with the value before and after, and nothing is ever edited out." },
      { ring: null },
      { say: 'OGE', text: 'So what did we just see?' },
      { say: 'OBI', text: 'Three things. An overdue filing was caught, reminded, and closed, and marked late. An AI forecast waited for a second person. And every step is in the audit log.' },
      { say: 'OBI', text: 'It is working in the demo, on sample data. What it saves TxDOT is not yet measured: the plan is to count late filings and staff hours, before and after. Thank you.' },
      { card: { kicker: 'PREP-5 · Final showcase', title: 'DebtBook · working in the demo', body: [SAMPLE, NARR, 'Demo day: 15 December 2026.'] }, hold: 3500 },
    ],
  },
};

// Spoken forms, so the voices say the names the way the speaker notes ask. As [pattern, spoken] pairs so the studio can
// map each spoken word back to the written word it came from (word timings for the spot-zoom).
export const SAY_RULES = [
  [/TxDOT's/g, "Tex Dot's"], [/TxDOT/g, 'Tex Dot'],
  [/\bOBI\b/g, 'Oh-bee'], [/\bObi\b/g, 'Oh-bee'],
  [/\bOge\b/g, 'Oh-geh'],
  [/\bGASB\b/g, 'gas-bee'],
  [/Series 2020B/g, 'Series twenty-twenty B'],
  [/2\.28 billion/g, 'two point two eight billion'],
  [/\bREQ-014\b/g, 'requirement fourteen'],
];
export const say = (text) => SAY_RULES.reduce((t, [re, to]) => t.replace(re, to), text);
