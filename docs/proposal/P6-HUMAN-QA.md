# P6: human QA sign-off (TxDOT RFO 601440000054425)

A person, not Claude, works through this list on the built package (`package/<version>/`) before the gold gate
(P7) and Ali's final sign-off. Tick each box only after looking at the PDF itself, not the Markdown source. If a
box fails, write the fix in the notes column. Then rebuild the package and start this list again.

Reviewer: ____________________  Package version: ____________  Date: ____________

## A. Pass/fail gate (Section 13, Section 14.1): a miss here eliminates the Response

| # | Check | Source | OK | Notes |
|---|---|---|---|---|
| A1 | All ten documents are present, each a **separate file**, with its section number and title in the header | RFO Section 13 | ☐ | |
| A2 | 1 Execution of Response is TxDOT's own form 3-02, every field filled and signed by an authorized signer | Section 13, N-15 | ☐ | |
| A3 | 4 Child Support Obligation Schedule: owners at or above 25% are listed. SSNs are on the form only, never in the repo or on Basecamp | Section 13, N-16 | ☐ | |
| A4 | 9 Addenda: every addendum issued (Addenda 1 and 2 at least) is signed and attached | ESBD, N-21 | ☐ | |
| A5 | The CPA vendor performance rating is A, B or C, and the CMBL registration is current. Practice run: [PRACTICE PLACEHOLDER: N-22 CPA vendor performance rating] | Section 14.1.2, N-22 | ☐ | |
| A6 | The Response goes in through the **Procurement Website** (Bonfire). Email submissions are invalid | Section 12 | ☐ | |
| A7 | It is submitted before the deadline: 22 Dec 2026, 3:00 PM CT on the ESBD listing (after Addenda 1 and 2), confirmed from the addenda text. Practice run: not submitted (Ali, 13 Dec 2026) | Section 8.5, N-21 | ☐ | |

## B. Content

| # | Check | OK | Notes |
|---|---|---|---|
| B1 | No `[PLACEHOLDER` text, yellow highlight, "DRAFT" banner or watermark is left in any PDF | ☐ | |
| B2 | 5 Approach to Work answers every SOW item in SOW order, including SOW 4–9 | ☐ | |
| B3 | SOW 1.6.7: the proposed platform's primary commercial offering includes municipal debt administration (N-01) | ☐ | |
| B4 | 10 AI Explanation answers points i–xii and the IRSR Section 5 duties, and says data stays in the contiguous US | ☐ | |
| B5 | Every RFO citation (section, form number, page) was checked against the RFO text | ☐ | |
| B6 | No invented facts: every name, date, figure, certification and customer reference has a source in NEEDS.md | ☐ | |
| B7 | 6 Assumptions and 7 Exceptions don't contradict the RFO (Section 5, Section 14.4). Every exception is one Ali approved (N-13) | ☐ | |

## C. Pricing (Ali and Kes only)

| # | Check | OK | Notes |
|---|---|---|---|
| C1 | 3 Price Schedule is TxDOT form 5-04 as issued, completed by Ali or Kes | ☐ | |
| C2 | Prices are the same everywhere they appear, and are rounded as the form says | ☐ | |
| C3 | No price appears in any other document, in the repo or on Basecamp | ☐ | |

## D. Format

| # | Check | OK | Notes |
|---|---|---|---|
| D1 | Page limits: none are stated in the RFO. Check any addendum for new ones | ☐ | |
| D2 | Each PDF opens, the text can be searched, page numbers run in order, and nothing is cut off | ☐ | |
| D3 | File names say what each file is and match the compliance matrix | ☐ | |
| D4 | The manifest's sha256 values match the files being uploaded | ☐ | |

## Sign-off

- [ ] Every row above is ticked, or its failure is fixed and re-checked.
- Reviewer's signature: ____________________

The P7 gold gate stays with a person: Claude prepares the package and this checklist, and a person submits.
