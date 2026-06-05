# MVP Design

## Goal

Build a personal-use local tax workbench that imports brokerage PDFs and CSV files, normalizes them into tax facts, computes the required T1 and T1135 fields, displays the return data in a Svelte UI, and writes pre-filled CRA PDFs for review.

The MVP is successful when it can reproduce the investment-related portions of historical filed T1 returns closely enough that differences are either corrected or documented.

## Current-Year Handling

On June 5, 2026, the current published CRA T1 tax package is the 2025 package. The 2026 tax year is not complete yet, so robotax should define "current taxation year" as "latest supported CRA package available in `tax-years/`".

Each supported year should have a versioned config:

```text
tax-years/<year>/
  forms.json             # CRA form URLs, local template filenames, PDF field maps
  lines.json             # T1 and schedule line definitions
  rates.json             # federal/provincial rates and thresholds
  t1135.json             # T1135 categories, thresholds, and field maps
```

Tax-year configs should include source URLs and retrieval dates. The app should warn when no config exists for the selected year.

## Architecture Choice

Start with a static SvelteKit SPA.

Reasons:

- It satisfies the privacy goal: documents stay in the browser.
- File input, drag-and-drop, CSV parsing, PDF text extraction, and PDF form filling are all viable in modern browsers.
- It keeps installation lightweight for personal use.
- The same codebase can later be wrapped by Electron or Tauri if native file access becomes worth it.

Electron/Tauri should be deferred until there is a concrete blocker, such as unreliable browser PDF parsing for a brokerage format, awkward multi-file project storage, or a need to call native libraries.

## Data Flow

```text
local files
  -> import adapters
  -> normalized tax facts
  -> validation and reconciliation
  -> tax calculations
  -> UI return view
  -> filled CRA PDFs
```

The UI should never calculate tax directly. It should render calculation outputs from the tax engine so that tests can run without a browser.

## Core Domain Model

The first domain model should separate facts from derived lines.

Facts:

- Taxpayer profile: name, SIN placeholder handling, address, province or territory of residence on December 31, marital status, filing year.
- Accounts: institution, account type, currency, registered versus non-registered, country exposure.
- Slips: T3, T5, T5008, T5007-style extension point, and brokerage-specific equivalents.
- Transactions: buys, sells, transfers, returns of capital, splits, foreign exchange conversions, fees.
- Holdings: year-end positions, cost amount, fair market value, country code, issuer/security metadata.
- Foreign income: dividends, interest, withholding tax, capital gains, and other foreign-source amounts.

Derived outputs:

- T1 line values and supporting schedule values.
- T1135 reporting threshold result.
- T1135 simplified reporting values when cost amount is more than $100,000 but not more than $250,000.
- T1135 detailed property/category rows when detailed reporting is required.
- Warnings, assumptions, and unresolved data gaps.

Every derived value should retain provenance:

```ts
type Provenance = {
  sourceFileId: string;
  sourceKind: "pdf" | "csv" | "manual" | "derived";
  parserId?: string;
  page?: number;
  row?: number;
  rawText?: string;
};
```

## Import Strategy

Use a small adapter interface:

```ts
type ImportAdapter = {
  id: string;
  label: string;
  detect(file: ParsedLocalFile): Promise<number>;
  parse(file: ParsedLocalFile, context: ImportContext): Promise<ImportResult>;
};
```

Detection returns a confidence score so the UI can select the likely parser and let the user override it.

Initial adapters:

- Brokerage CSV transactions.
- Brokerage annual trading summary PDF.
- Brokerage T3/T5/T5008 PDF package, if applicable.
- Manual correction import for facts that are easier to enter than parse.

The MVP can use parser shortcuts for known personal brokerage formats, but each shortcut should be isolated inside an adapter with explicit fixture tests.

## Calculation Strategy

Calculations should be pure TypeScript functions:

```text
facts + tax-year config -> return model
```

The first implementation should focus on:

- Investment income.
- Capital gains and losses.
- Foreign tax paid.
- Carry-forward data needed to reconcile prior-year capital losses, if present.
- T1135 reporting status and categories.

Do not start by implementing the entire T1. Instead, add line support in the order required to reproduce historical returns.

## T1135 Notes

CRA guidance says Form T1135 is required when the total cost amount of specified foreign property exceeds $100,000 at any time in the year. The CRA Q&A also states that the threshold is based on cost amount, generally adjusted cost base, not fair market value.

The MVP should:

- Exclude registered plans such as RRSPs and TFSAs from T1135 facts.
- Track cost amount across the year, not only at year end.
- Separate country of issuer from brokerage account location.
- Support simplified reporting for eligible years and detailed reporting when required.
- Generate warnings when security country, cost amount, or foreign income classification is missing.

## PDF Filling

Use CRA fillable/saveable PDFs as templates where possible.

Implementation steps:

1. Download CRA templates into a local ignored cache or a checked-in metadata-only registry.
2. Extract field names with a script or utility.
3. Store field mappings in `tax-years/<year>/forms.json`.
4. Fill PDFs with `pdf-lib`.
5. Save generated PDFs from the browser.

The app should show both:

- A structured web view of the calculated form data.
- A generated PDF preview/download.

For historical years, PDF field names may differ. Field maps must be per-year, not global.

## UI Shape

The first UI should be a workbench, not a landing page.

Primary views:

- Project: select tax year, taxpayer profile, province or territory.
- Imports: add files, show detected parser, parse status, source summaries.
- Facts: inspect normalized slips, trades, holdings, and manual corrections.
- Return: show T1 lines, schedules, and T1135 values with provenance.
- Review: unresolved warnings, comparison against expected filed values, PDF export.

The UI should support manual overrides for MVP practicality, but overrides must be visible and traceable.

## Testing Plan

Unit tests:

- CSV parser fixtures.
- PDF parser fixtures using text snapshots.
- T1135 threshold and category calculations.
- T1 investment line calculations.
- PDF field mapping completeness for supported forms.

Golden-master tests:

- One private fixture set per historical tax year.
- Expected line values copied from filed returns.
- Test output that explains mismatches by line, not just pass/fail.

Privacy:

- Real slips, returns, generated PDFs, and personal fixture data should be excluded by `.gitignore`.
- Sanitized fixture samples can be committed later.
- Personal identifiers should be redacted in any checked-in test data.

## MVP Milestones

### Milestone 1: Project Skeleton

- Initialize SvelteKit static app.
- Add TypeScript tax model package under `src/lib/tax`.
- Add test runner and first schema tests.
- Add `.gitignore` for private tax documents and generated PDFs.

### Milestone 2: Year and Form Registry

- Add `tax-years/2025` config with CRA source URLs.
- Add one historical year config for comparison.
- Build a utility to list PDF form fields.
- Prove one field can be filled in a CRA PDF.

### Milestone 3: Imports

- Implement first brokerage CSV parser.
- Implement one brokerage PDF parser if needed.
- Render parsed facts in the UI.
- Add parser fixture tests.

### Milestone 4: T1135

- Compute specified foreign property threshold.
- Support simplified and detailed reporting data.
- Fill the T1135 PDF.
- Add warnings for incomplete classification.

### Milestone 5: T1 Investment Lines

- Compute investment income and capital gains lines needed for the historical fixture set.
- Show per-line provenance.
- Fill supported T1 fields.
- Compare generated line values against expected filed-return values.

### Milestone 6: Historical Reconciliation

- Add private fixture sets for each historical year.
- Create a reconciliation report.
- Document all remaining known differences.

## Risks

- CRA PDF field names may change between years.
- Brokerage PDFs may be hard to parse reliably in-browser.
- T1 calculations can expand quickly once non-investment situations enter scope.
- Foreign property cost amount may require transaction-level reconstruction, not just year-end statements.
- Current-year CRA forms may not be available until after the tax year closes.

## Open Decisions

- Province or territory for the initial T1 package.
- Which brokerage reports to support first.
- Whether historical fixtures will use exact private documents or sanitized snapshots.
- Whether generated PDFs are enough for filing, or whether robotax should only produce a review packet.
- Whether to use Electron/Tauri after the first browser parsing spike.
