# Section 10 – Artificial Intelligence Explanation

Response to TxDOT Solicitation No. 601440000054425, DebtBook's-Debt Management · Respondent: Colaberry ·
DRAFT v1 / NOT FOR SUBMISSION

> RFO Section 13, Section 10 asks for "a detailed explanation of all Artificial Intelligence, whether proprietary or
> publicly available, that Respondent may use in the delivery of the Work". If any AI is used, the
> explanation must cover points i–xii. It becomes an Exhibit to the Contract on award. "Artificial
> Intelligence", "AI System" and "Human-in-the-Loop" have the meanings in the Information Resources and
> Security Requirements (IRSR).

**AI in the proposed platform.** We offer only the AI functions the chosen platform provides (N-32, decided by Ali,
13 Dec 2026). There is at most one AI function in the platform: a **debt risk rating** that feeds the debt-service forecast
(SOW 1.6.10), offered as AI only if the platform has it (N-10).
- **Who provides it.** [PLACEHOLDER: N-10 whether the rating is a function of the chosen platform or a
  Colaberry function added to it, and whether the platform has any other AI features. Each one must be
  listed here.]
- **What our prototype does in its place.** No AI model runs in our connected demo or working prototype;
  both use sample data only. In the prototype the rating is produced by a transparent, rules-based stand-in
  that calls no AI service (STORY-002): each rule shows its points and its reason, a debt with missing
  inputs gets an alert naming them instead of a rating, every run is logged with the user and the time,
  and each rating is marked advisory and "awaiting review". The prototype does not yet record the accept or
  override step itself. The prototype's forecasting arithmetic
  (STORY-009, STORY-011) is deterministic and uses no AI. The prototype also has a rules-based scoring aid
  for evaluators (STORY-008). The prototype's forecasting and scoring are rules-based, not AI, and are not
  offered to TxDOT as AI functions.
- AI is not used for disclosure filing, accounting entries, payments or access decisions.
- No AI System in this Response interacts directly with members of the public. Only TxDOT staff see the
  rating.

The points below explain the platform's AI function. The AI writing assistants used by our people are
explained separately after them, also against points i–xii.

| RFO point | Explanation |
|---|---|
| **i. Actions and outputs** | The AI proposes a risk rating (for example low, moderate or elevated) for a debt obligation, with the reasons for it. The rating feeds the forecast for that obligation. |
| **ii. What it recommends, decides, documents, reports or affects** | It **recommends** only. It decides nothing. The rating and the forecast it feeds are not released until a TxDOT debt manager accepts or overrides it, and that decision is recorded. |
| **iii. How it is used in the solution** | It runs when a forecast is refreshed. The proposed rating appears in the debt manager's review queue ("AI risk ratings to accept or override") beside the obligation's case file. |
| **iv. Optional or mandatory** | **Proposed as optional**: TxDOT can switch it off, and forecasts then run on the debt manager's own rating. To be confirmed with the platform. [PLACEHOLDER: N-10] |
| **v. Human-in-the-Loop** | **Always**, in the IRSR's sense: a person reviews, validates or overrides every output "before any final decision or action is taken". In the demo's words, an AI rating "is a proposal. It counts, and the forecast it feeds is released, only after a person reviews it." An override is kept with the reviewer's name and time. Demonstrated in a working prototype on sample data (STORY-002): every rating is marked advisory and "awaiting review", and every run is logged with the user and the time. The prototype does not yet record the accept or override step itself. |
| **vi. Types of data** | Debt-obligation records: principal, rates, maturity and payment schedules, payment history, and disclosure-filing status. No personal data about members of the public. |
| **vii. Classification and categorization** | IRSR Section 2 classifies TxDOT data as Public, Sensitive, Confidential or Regulated. Much debt information is published, but internal forecasts and working records may not be. We propose to handle all data the AI uses as at least **Sensitive Data** (IRSR 4.5(1)(B): Low Baseline with Sensitive overlay; encrypted under IRSR 3.5) unless TxDOT classifies it higher. TxDOT's classification governs. [PLACEHOLDER: N-11 TxDOT's classification of debt-portfolio data.] |
| **viii. Data handling** | **Transfer outside TxDOT.** The platform is delivered as SaaS (SOW 1), so the data the AI uses is held in the platform's hosted environment, outside TxDOT's own systems, and nowhere else. All data the AI uses is stored, processed, accessed and transmitted only within the contiguous United States (IRSR 3.7), encrypted at rest and in transit (IRSR 3.5). **TxDOT data is not used to train or improve any AI model** (IRSR 5.7). Data does not leave the approved environment for any model provider outside it. [PLACEHOLDER: N-10 the model provider, if any, and where its processing happens; it must meet IRSR 3.7, or the function is not offered.] |
| **ix. Bias and hallucination controls** | The rating must cite the record fields it used, and a rating with no supporting fields is not shown. A person reviews every rating (v). Overrides are tracked, so systematic disagreement is visible and reviewed. In our working prototype on sample data (STORY-002) each rule behind a rating shows its points and its reason, so the reviewer sees exactly why a level was given. |
| **x. Reliability assessment** | **Go-live gate.** During the pilot, AI ratings are compared with the debt managers' own ratings on migrated data. Before the pilot, TxDOT sets in writing the agreement rate the AI must reach. The function is switched on for live use after go-live only if it meets that rate, and every disagreement has been reviewed with TxDOT. After go-live, the agreement rate is reported to TxDOT each quarter, and the function is switched off if it falls below the rate. |
| **xi. Unexpected inputs and edge cases** | Missing or inconsistent data stops the rating and asks for a person; it never guesses. A failed feed stops the job instead of using stale or unsecured data. The connected demo (STORY-900) shows a cash-management feed failure stopping the job. In our working prototype on sample data, a debt with missing inputs gets an alert naming them instead of a rating (STORY-002), and a forecast with missing or contradictory data is flagged and left out of the totals rather than estimated (STORY-009, STORY-011). |
| **xii. AI Systems used, developed or incorporated** | [PLACEHOLDER: N-10 name and version of each AI System, and who provides it.] |

**AI used by our people in delivering the Work.** RFO Section 13, Section 10 covers all AI "that Respondent
may use in the delivery of the Work", not only AI in the platform, and IRSR 5.1 applies to all
Contractor-Related Entities. Colaberry discloses that its staff may use AI writing assistants to draft
documentation, training material and configuration notes for the Work (N-31, decided by Ali, 13 Dec 2026).
They are not part of the platform and are not offered to TxDOT. The same points i–xii apply to them:

| RFO point | Explanation (AI writing assistants) |
|---|---|
| **i. Actions and outputs** | Draft text only: wording for documentation, training material and configuration notes. They produce nothing else. |
| **ii. What it recommends, decides, documents, reports or affects** | They recommend nothing and decide nothing. They take no action in the platform and do not touch TxDOT systems; they only help a person write. Nothing they draft is used until a person approves it (v). |
| **iii. How it is used in the solution** | Used by Colaberry staff to draft documentation, training material and configuration notes for the Work. Not used in the platform, in its data, or in any decision about TxDOT debt. |
| **iv. Optional or mandatory** | **Optional.** Every document can be written without them, and the Work does not depend on them. |
| **v. Human-in-the-Loop** | **Always.** Every draft an AI writing assistant produces is reviewed and approved by a named person before it is used. |
| **vi. Types of data** | Only the text a Colaberry person enters for the assistant to draft from. No TxDOT confidential data is entered into these assistants. [PLACEHOLDER: N-33 whether the rule is "no TxDOT data other than Public data" (IRSR Section 2 has four categories: Public, Sensitive, Confidential, Regulated), rather than "no TxDOT confidential data"] |
| **vii. Classification and categorization** | IRSR Section 2 classifies TxDOT data as Public, Sensitive, Confidential or Regulated. No TxDOT confidential data is entered into these assistants; the exact rule for the other categories is open. [PLACEHOLDER: N-33 whether the rule is "no TxDOT data other than Public data" (IRSR Section 2 has four categories: Public, Sensitive, Confidential, Regulated), rather than "no TxDOT confidential data"] |
| **viii. Data handling** | **TxDOT data is not used to train or improve any AI model** (IRSR 5.7). Only data that the rule above allows is entered. |
| **ix. Bias and hallucination controls** | The named reviewer checks each draft against the configuration record and the RFO before it is used, and corrects or rejects anything that does not match them. |
| **x. Reliability assessment** | Each draft's reviewer sign-off is recorded. A draft without a recorded sign-off is not used. |
| **xi. Unexpected inputs and edge cases** | Anything uncertain or unsupported in a draft goes to a person to decide; the assistant's wording is never relied on to settle it. |
| **xii. AI Systems used, developed or incorporated** | [PLACEHOLDER: N-31 tool names: the AI writing assistants Colaberry actually uses, each named here with its provider. Not guessed.] |

## How we meet IRSR Section 5 (Artificial Intelligence)

Each commitment covers both the platform's AI function and the AI writing assistants used by our people.

| IRSR | Our commitment |
|---|---|
| 5.1 | Covers the platform's AI function and the AI writing assistants, and every Contractor-Related Entity. No AI functionality or AI System beyond this Explanation is used without TxDOT's prior written consent. We give TxDOT prior notice of any new or materially modified AI System or function, and do not use it until TxDOT consents in writing. |
| 5.2 | Our AI processes and controls will be set out in a Contractor Artificial Intelligence policy (the "Vendor Artificial Intelligence policy" of the Artificial Intelligence attachment to the SOW, SOW 3.1), with the documentation needed to show compliance with AI Laws, covering both the platform's AI function and the AI writing assistants, before either is used. We make it available to TxDOT on request, with descriptions of the controls, and answer TxDOT's questions on our responsible AI practices. |
| 5.3 | We maintain technical and organizational measures, at our expense, so that the platform's AI function and the AI writing assistants comply with AI Laws, TxDOT AI policy and TxDOT governance. |
| 5.4 | We implement, at our expense, the AI risk management framework published by the National Institute of Standards and Technology (NIST) for the platform's AI function and for our use of AI writing assistants. |
| 5.5 | Everyone working on the platform's AI function or using the AI writing assistants follows the Code of Ethics and Ethical Principles of Artificial Intelligence in 1 TAC Section 219.11. |
| 5.6 | Neither interacts with members of the public: the platform's rating is used only by TxDOT staff, and the AI writing assistants are used only by Colaberry staff. The public-disclosure duty therefore does not arise. If that changes, the plain-language disclosure in 5.6 is shown before the first interaction. |
| 5.7 | Covers the platform's AI function and the AI writing assistants. We accept TxDOT's categorization of each AI System, including as a Heightened Scrutiny Artificial Intelligence System under 1 TAC Chapter 219, and assist TxDOT, at our expense, in completing an AI Risk and Impact Assessment. TxDOT data is not used to train or improve any AI model, in the platform or in any AI writing assistant. |

**Demonstrated on sample data:** in the connected demo (STORY-900), the 2027 forecast for Series 2020B waits
for the debt manager. "Rating accepted. The 2027 forecast for this debt is now reviewed." Demo:
https://obianams04.github.io/debtbook-debt-management/demo/ . Working prototype (STORY-002, STORY-009,
STORY-011): https://obianams04.github.io/debtbook-debt-management/app/ . Both use sample data only, no AI
model runs in either, and no TxDOT system is connected.
