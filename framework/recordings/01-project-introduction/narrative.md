# PREP-1 · Project introduction · the demo narrative (hand-in text)

This is the text for the portal's Prepare stage ("Write it"). Every fact comes from this repository:
`docs/REQUIREMENTS.md`, `demo/demo-spec.json` and `framework/PROJECT-FRAMEWORK.md`. DebtBook is a demo on made-up
sample data. Nothing is connected to TxDOT, and nothing runs in production.

---

**The problem.** A TxDOT debt manager has to keep every bond, its payment schedule and its disclosure filings in step,
and has to file a disclosure on time when something happens to a bond, for example a rating agency watch. The
solicitation asks for one system of record for all of TxDOT's debt, with disclosure reminders and an audit history.
What a missed or late filing costs TxDOT today is not yet measured: the solicitation gives no figure, so none is
claimed. It is the first question for the contract manager.

**The one moment.** The case file for Mobility Fund Bonds, Series 2020B. A rating agency put the series on watch, and
its event notice was due on 8 December and is not filed. One screen shows the debt with its payments, filings and
forecast, flags the notice as overdue, and shows that the AI-drafted 2027 forecast is held because it still assumes the
old rating. The debt manager accepts or overrides it, and the review badge, the forecast and the activity log all change
together.

**The guardrail.** The AI never decides. It drafts forecasts and risk ratings and holds them until a named person accepts
or overrides each one. Access goes through TxDOT identity management: in the demo, a deactivated vendor account asks for
a payment line, is refused, sees nothing, and the refusal is on the activity log. When the cash-management feed fails,
the job stops rather than send over an unsecured channel. Both are shown on screen (Activity log, Connections, Rules).

**What the human still decides.** Every forecast, every risk rating and every filing.

**The next work.** The proposal, due 15 December 2026. Then STORY-001, create and manage debt records, which is done when
the portal verifies it from the repository.
