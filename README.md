# robotax

robotax is a local-first Canadian personal tax preparation tool for producing pre-filled T1 and T1135 PDFs from brokerage documents. The initial goal is narrow: support one taxpayer's historical brokerage reports well enough to compare robotax's computed T1 data against actual filed returns for roughly the last decade.

The intended output is:

- A pre-filled CRA PDF for the supported tax year, starting with the current available tax package.
- A browser UI that shows the same computed return data, including source traceability.
- A reproducible audit trail from imported slips, brokerage PDFs, and CSV files to tax lines.

As of June 5, 2026, the current published CRA T1 package is for the 2025 tax year. robotax should keep tax-year definitions data-driven so that the app can support historical years and update when new CRA packages are available.

## Scope

MVP scope:

- Canadian T1 return data needed for investment-heavy personal returns.
- Form T1135, including the simplified versus detailed reporting decision.
- Brokerage PDF and CSV imports, initially optimized for the specific reports used by this project.
- Slip-style inputs such as T3, T5, T5008, and similar brokerage-issued documents where needed.
- PDF generation by filling CRA fillable/saveable forms.
- Historical comparison against previously filed returns.

Explicit non-goals for the MVP:

- NETFILE, EFILE, or CRA-certified electronic filing.
- Full coverage for every Canadian tax situation.
- Hosted storage or server-side document processing.
- Automated tax advice beyond deterministic calculations and warnings.

robotax is not tax advice. It should be treated as a calculation and document-preparation assistant whose output is manually reviewed before filing.

## Product Direction

The preferred architecture is a SvelteKit static SPA that runs entirely in the browser:

- Users select local PDFs and CSVs through browser file inputs.
- Parsing, calculation, validation, and PDF filling happen client-side.
- No documents are uploaded anywhere.
- Persisted state uses local browser storage or an exported project file.

An Electron or Tauri wrapper remains an option if the browser-only approach becomes too limiting for local file access, PDF parsing, native command-line tools, or secure long-term storage.

## Key References

- CRA T1 income tax package: https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package.html
- Example 2025 T1 General page: https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/alberta/5009-r.html
- CRA T1135 form page: https://www.canada.ca/en/revenue-agency/services/forms-publications/forms/t1135.html
- CRA T1135 questions and answers: https://www.canada.ca/en/revenue-agency/services/tax/international-non-residents/information-been-moved/foreign-reporting/questions-answers-about-form-t1135.html

## Development

Install dependencies and run the local SvelteKit app:

```sh
nix develop
npm install
npm run dev
```

Run checks:

```sh
npm run check
npm run lint
npm run test:unit -- --run
npm run test:e2e
npm run build
```

The scaffold uses SvelteKit with the static adapter, TypeScript, ESLint, Prettier, Vitest, and Playwright.

The Nix development shell provides Node 24 plus PDF inspection tools (`qpdf` and `poppler-utils`) used to validate CRA fillable PDF smoke tests.

E2E tests follow the project methodology in [E2E_GUIDE.md](./E2E_GUIDE.md). Intentional visual changes should be captured with:

```sh
npm run test:e2e:update-snapshots
```

## Implementation Principles

- Keep every calculation explainable and traceable back to source documents.
- Model tax years explicitly; never infer current-year forms from code constants alone.
- Prefer deterministic parsers for known brokerage files before introducing AI or fuzzy extraction.
- Preserve raw imported files separately from normalized tax facts.
- Treat tax-line mappings as data tables with tests, not scattered UI logic.
- Make personal shortcuts explicit and easy to replace later.

## Suggested Technology

- SvelteKit with static adapter for the UI.
- TypeScript for all tax models and calculations.
- pdf.js for browser-side PDF text extraction.
- qpdf-run and pdf-lib for browser-side CRA fillable PDF smoke tests.
- Papa Parse or a similar CSV parser for brokerage files.
- Zod or Valibot for schema validation of imported facts and tax-year configs.
- Vitest for unit and golden-master tests.
- Playwright for end-to-end import and UI tests.

## Repository Layout

The source tree starts with:

```text
src/
  lib/
    imports/        # PDF and CSV parser adapters
    tax/            # normalized tax facts, calculations, line mappings
    forms/          # CRA PDF template metadata and fill adapters
    storage/        # local project save/load
    validation/     # consistency checks and warnings
  routes/           # SvelteKit app routes
tax-years/
  2025/
fixtures/
  README.md         # describes private fixture handling; real documents stay ignored
tests/
```

## Development Plan

1. Create a static SvelteKit app and core TypeScript tax model.
2. Add tax-year configuration for one known historical year and the current available CRA tax package.
3. Implement CSV import for the easiest brokerage source.
4. Implement T1135 calculation and PDF filling.
5. Implement the subset of T1 investment lines needed for historical comparison.
6. Add private golden-master fixtures for real historical returns and brokerage reports.
7. Iterate until computed outputs match filed returns or differences are explained.

See [MVP_DESIGN.md](./MVP_DESIGN.md) for the first implementation design.

## License

robotax is licensed under the GNU General Public License v3.0. See [LICENSE](./LICENSE).
