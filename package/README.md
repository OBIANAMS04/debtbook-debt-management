# Proposal package: DRAFT / NOT FOR SUBMISSION

Submission package for TxDOT Solicitation No. 601440000054425, "DebtBook's-Debt Management". Respondent: Colaberry.
Story: STORY-P7. "On go, assemble the submission package: PDFs + sealed price file + compliance matrix + manifest,
marked DRAFT / NOT FOR SUBMISSION until a human submits."

**Exporting is not submitting.** Nothing in this folder has been sent to TxDOT. Every page is watermarked
DRAFT / NOT FOR SUBMISSION, and `manifest.json` keeps `go_decision: null` until a person decides.

## What is in a package folder (for example `draft-v1/`)

| File | What it is |
|---|---|
| `Section-01-…pdf` to `Section-10-…pdf` | One PDF per RFO Section 13 section, each with the Section 13 header ("Section N – Title"), the solicitation line, page numbers, a DRAFT banner and a diagonal watermark. Open needs show as yellow [PLACEHOLDER] text. Not encrypted, not password protected, nothing embedded (RFO Section 13). |
| `html/` | The printable page each PDF was printed from. |
| `price/PRICE-FILE-SEALED.txt` | A placeholder only. The Price Schedule (5-04 Price Schedule.xlsx) is completed and sealed by Ali and Kes, is never in this repository, and is added by them at submission. No numbers are written here. |
| `compliance-matrix.html` / `.pdf` | Every RFO Section 13 section, every SOW item (1 to 3.1) and AI points i–xii, with where the draft addresses it and its status: addressed, placeholder or missing. Internal; not one of the ten sections. |
| `manifest.json` | Build time, draft folder, git commit, status, `go_decision: null`, each file's bytes and sha256, placeholders per section and the open needs (N-xx). |
| `preview-section-05.png` | The first screen of Section 5, to check the header, banner and watermark at a glance. |

## Rebuild

```
node scripts/build-proposal-package.mjs [draftDir=docs/proposal/draft-v1] [outDir=package/draft-v1]
```

It needs Playwright in the sibling `../rec-tools` folder and prints with installed Edge (bundled Chromium if Edge
is missing). It stops with an error if any of the ten section files is missing.

## From draft to submitted: the steps, in order

1. **Close the placeholders.** Each [PLACEHOLDER: N-xx] names an open need (see `manifest.json` → `open_needs` and
   `docs/proposal/NEEDS.md`). Fix them in the draft, never in the PDFs, then rebuild. The compliance matrix should
   show no `missing` rows and no `placeholder` rows.
2. **The gold gate: a human go/no-go.** A person who is not the drafter reviews the package and decides go or no-go.
   The builder never sets `go_decision`, and Claude never makes this decision.
3. **Ali and Kes add the sealed price file.** They complete TxDOT's 5-04 Price Schedule themselves and add it to the
   package outside this repository. Pricing is never drafted, estimated, committed or posted on Basecamp.
4. **Signatures and forms.** Ali signs the Execution of Response, any Addenda and the TxDOT forms; owner details for
   the Child Support Obligation Schedule go only on TxDOT's form.
5. **Hand-off email.** The package goes to Sharath by email with **"[Gov Proposal]"** in the subject.
6. **Sharath submits** on TxDOT's Procurement Website (Euna) before the Response Deadline (RFO Section 12: "one signed and
   dated Response through the Procurement Website"; Section 12.2: a Response emailed to TxDOT personnel "will be invalid").

Until step 6 is done by a person, this is a draft. Exporting is not submitting.
