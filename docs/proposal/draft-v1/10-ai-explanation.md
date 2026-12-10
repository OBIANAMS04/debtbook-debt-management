# Section 10 – Artificial Intelligence Explanation

Response to TxDOT Solicitation No. 601440000054425, DebtBook's-Debt Management · Respondent: Colaberry ·
DRAFT v1 / NOT FOR SUBMISSION

> RFO §13 Section 10 asks for "a detailed explanation of all Artificial Intelligence, whether proprietary or
> publicly available, that Respondent may use in the delivery of the Work". If any AI is used, the
> explanation must cover points i–xii. It becomes an Exhibit to the Contract on award.

**AI we propose to use.** One AI-assisted function: a **debt risk rating** that feeds the debt-service
forecast (SOW 1.6.10).
- [PLACEHOLDER: N-10 confirm whether the chosen platform has its own AI features; each one must be listed
  here too.]
- AI is not used for disclosure filing, accounting entries, payments or access decisions.

| RFO point | Explanation |
|---|---|
| **i. Actions and outputs** | The AI proposes a risk rating (for example low, moderate or elevated) for a debt obligation, with the reasons for it. The rating feeds the forecast for that obligation. |
| **ii. What it recommends, decides, documents, reports or affects** | It **recommends** only. It decides nothing. The rating and the forecast it feeds are not released until a TxDOT debt manager accepts or overrides it, and that decision is recorded. |
| **iii. How it is used in the solution** | It runs when a forecast is refreshed. The proposed rating appears in the debt manager's review queue ("AI risk ratings to accept or override") beside the obligation's case file. |
| **iv. Optional or mandatory** | **Optional.** TxDOT can switch it off, and forecasts then run on the debt manager's own rating. [PLACEHOLDER: N-10 confirm with the platform.] |
| **v. Human-in-the-Loop** | **Always.** An AI rating "is a proposal. It counts, and the forecast it feeds is released, only after a person reviews it." An override is kept with the reviewer's name and time. |
| **vi. Types of data** | Debt-obligation records: principal, rates, maturity and payment schedules, payment history, and disclosure-filing status. No personal data about the public. |
| **vii. Data classification** | Classified under TxDOT's scheme in the Information Resources and Security Requirements. [PLACEHOLDER: N-11 TxDOT's classification of debt-portfolio data, confirmed at kickoff.] |
| **viii. Data handling** | Data stays in the system's approved hosting region and is encrypted at rest and in transit. **TxDOT data is not used to train or improve any AI model**, and it is not transferred outside TxDOT's approved environment. [PLACEHOLDER: N-10 the model provider and where processing happens.] |
| **ix. Bias and hallucination controls** | The rating must cite the record fields it used, and a rating with no supporting fields is not shown. A person reviews every rating (v). Overrides are tracked so systematic disagreement is visible. |
| **x. Reliability assessment** | During the pilot, AI ratings are compared with the debt managers' own ratings on migrated data. The agreement rate and every disagreement are reported to TxDOT before go-live. |
| **xi. Unexpected inputs and edge cases** | Missing or inconsistent data stops the rating and asks for a person; it never guesses. A failed feed stops the job instead of using stale or unsecured data. The demo shows a cash-management feed failure stopping the job. |
| **xii. AI Systems used, developed or incorporated** | [PLACEHOLDER: N-10 name and version of each AI System, and who provides it.] |

**Commitment.** No AI beyond what this Explanation lists is used or implemented without TxDOT's prior
written consent (Information Resources and Security Requirements §5).

**Demonstrated:** in the demo, the 2027 forecast for Series 2020B waits for the debt manager. "Rating
accepted. The 2027 forecast for this debt is now reviewed." Demo:
https://obianams04.github.io/debtbook-debt-management/demo/ (sample data, no TxDOT system connected).
