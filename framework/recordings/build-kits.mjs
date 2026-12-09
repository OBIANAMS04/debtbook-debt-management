// Builds the narrated decks for the DebtBook demo-prep recordings (PREP-1 first).
// Every fact comes from this repo: docs/REQUIREMENTS.md, demo/demo-spec.json and framework/PROJECT-FRAMEWORK.md.
// Run: node framework/recordings/build-kits.mjs   -> framework/recordings/<kit>/presentation.html
import { buildDeck } from './studio/deck-builder.mjs';
import { fileURLToPath } from 'node:url';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
export const SAMPLE = 'A clickable demo on made-up sample data. Nothing is connected to TxDOT.';

// ---------- PREP-1 · Project introduction (90 seconds, one slide) ----------
// The four beats the portal's rubric asks for, in order: the person and their problem (20 s), what it costs them
// (20 s), what the project changes (30 s), the next milestone (20 s). The spoken lines live in studio/plans.mjs so the
// live demo glimpse can sit between them; the deck carries only the slide.
export const intro = {
  title: 'DebtBook · Project introduction', kicker: 'Project introduction · DebtBook',
  slides: [
    { title: 'One system of record for TxDOT\'s debt', lede: SAMPLE, cols: 2,
      tiles: [
        { h: '1 · The person and the problem', p: ['A TxDOT debt manager keeps every bond, its payment schedule and its disclosure filings in step.', 'The solicitation asks for one system of record, with disclosure reminders and an audit history.'] },
        { h: '2 · What it costs', p: ['Not yet measured. The solicitation gives no figure, so none is claimed here.', 'It is the first question for the contract manager.'], tone: 'warn' },
        { h: '3 · What changes, and what a person decides', p: ['One case file shows a debt with its payments, filings and forecast, and flags what is overdue.', 'AI drafts forecasts and risk ratings and holds them; the debt manager accepts or overrides each one.'], tone: 'ok' },
        { h: '4 · The next milestone', p: ['The proposal, due 15 December 2026.', 'Then STORY-001, create and manage debt records: done when the portal verifies it from the repository.'] },
      ],
      say: [['OBI', 'One system of record for TxDOT\'s debt.']] },
  ],
};

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  console.log(buildDeck(intro, here('./01-project-introduction/presentation.html')));
}
