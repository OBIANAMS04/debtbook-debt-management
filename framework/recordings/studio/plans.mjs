// What each DebtBook demo-prep video shows and says, step by step. record.mjs plays these on stage.html.
// Step kinds: card (title card), deck (+ slide), load (open a page of this site in the screen), say (one line:
// OBI presents, OGE is the co-host), ring (highlight a box: a CSS selector, "text:..." or "button:..."; null clears),
// pause (ms). On deck slides the studio spot-zooms on the box a line names; on loaded pages the plan rings explicitly.
// Every fact comes from this repo (docs/REQUIREMENTS.md, demo/demo-spec.json, framework/PROJECT-FRAMEWORK.md).

const NARR = 'Narrated by OBI (male) with co-host Oge (female) in synthetic voices. The demo is real, on made-up sample data.';
const SAMPLE = 'DebtBook is a demo on made-up sample data. Nothing is connected to TxDOT.';
const DECK1 = 'framework/recordings/01-project-introduction/presentation.html';

export const plans = {
  'prep-1-project-introduction': {
    title: 'DebtBook · Project introduction',
    rate: 1.12, // the brief is ninety seconds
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
      { ring: 'tr:has-text("Not filed")' },
      { say: 'OBI', text: 'Here is what changes. One case file shows a debt with its payments, filings and forecast, and flags the Series 2020B event notice as overdue.' },
      { ring: 'tr:has-text("Held for review")' },
      { say: 'OGE', text: 'So does the AI decide?' },
      { say: 'OBI', text: 'No. It drafts the forecast and the risk rating, and holds them. The debt manager accepts or overrides each one.' },
      { ring: null },
      { deck: DECK1, slide: 1 },
      { say: 'OGE', text: "What's next?" },
      { say: 'OBI', text: 'The proposal, due fifteen December. Then the first build story, creating and managing debt records. It is done when the portal verifies it from the repository, not before. Thank you.' },
      { card: { kicker: 'Project introduction', title: 'DebtBook · TxDOT debt management', body: [SAMPLE, NARR] }, hold: 1200 },
    ],
  },
};

// Spoken forms, so the voices say the names the way the speaker notes ask.
export const say = (text) => text
  .replace(/TxDOT's/g, "Tex Dot's").replace(/TxDOT/g, 'Tex Dot')
  .replace(/\bOBI\b/g, 'Oh-bee').replace(/\bObi\b/g, 'Oh-bee')
  .replace(/\bOge\b/g, 'Oh-geh')
  .replace(/\bGASB\b/g, 'gas-bee')
  .replace(/Series 2020B/g, 'Series twenty-twenty B');
