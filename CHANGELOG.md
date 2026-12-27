# Changelog

All notable changes to `do-assist` will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Fixed
- The printed mirror was redone as a compact form with numbered boxes, dates as DD/MM/AAAA, SIM and IBGE codes only in coder mode, and no browser header or footer.
- Changing the UF now clears the municipality and its IBGE code; free-typed names no longer keep a previous code.
- CID-10 search: acronyms combined with a qualifier (`ca de pulmao`, `infarto cerebral`, `avc isquemico`) now rank the matching codes first, with plural-insensitive matching.
- JSON export omits values left over in hidden blocks (Campo 37, Bloco IV, Bloco VII).
- Ages above the unit's range (e.g. 150 days) are reported as errors instead of being truncated.
- The default date of death uses the local day instead of the UTC day.
- Guided mode always places the final event on line (a), with no gaps in short chains.
- Switching to a fetal death clears the DNV number, which could not be erased afterwards.
- Select fields show the option label (`1 — Hospital`) instead of the stored code; fields 32, 33 and 50 are labelled in print.
- "Limpar", "Exemplo", reload and tab close ask for confirmation when the form holds typed data.
- Long diagnoses no longer push the page wider than the screen.
- State and age-unit selects have accessible names.
- Ill-defined underlying causes (Modification Rule A) and `I64` are now flagged.
- An injury code (`S00`–`T98`) as underlying cause is now an error: it must be the external cause.
- Missing age, future date of death and onset times that contradict the causal chain are reported.
- Age limits follow the DO manual (days up to 29); age is neither asked nor exported for fetal deaths.
- The example no longer puts cardiac arrest on line (a).
- GitHub Pages is only published when the unit tests and the type check pass.
- README rewritten with a limitations section.
- The app opens without internet after the first visit (service worker). A new version waits until you click "Atualizar".
- Vitest 4.1.12 (development only) closes the `npm audit` advisories in `tinypool` and `@vitest/mocker`.
- The CID-10 table gained 130 codes from the official 2019 list (e.g. `N18.1`–`N18.5`, which were suggested but missing) and marks 76 more excluded codes.
- Field 10 (Sex) now displays `M / F / I` as on the physical DO (keeping `1 / 2 / 0` in the SIM JSON export); field 18 labels residence as the mother's in fetal deaths; field 31 accepts `99` (Ignorado); field 50 asks for the police report number when source is `1 — Ocorrência policial`.
- README now lists the DO fields intentionally omitted for LGPD privacy or scope.

### Added
- `INTERVALOS` object in the JSON export with the onset-to-death time of each line.

## [0.1.0] - 2026-12-26

### Added
- Offline DATASUS `CID10CSV.zip` build script (`scripts/build_cid10_dataset.py`) producing 12,451 official subcategories (`public/data/cid10.json`).
- Fast PT-BR clinical search engine with medical acronyms/synonyms, sex-restriction demotion, and `CAUSAOBITO`/`GARBAGE_CODES` tagging (`src/lib/cidSearch.ts`).
- Adaptive DO form (`Bloco I/II`, `Bloco IV` fetal/<1 ano, `MIF 10–49 anos`, `Bloco VII` causas externas) and dual-mode `Bloco V` (Direct DO order & Guided chronological order).
- Real-time deterministic validation engine and quality score panel (`src/lib/simRules.ts`).
- Printable DO verification mirror (`@media print`) and SIM-schema JSON export (`src/lib/simExport.ts`).
- Optional IBGE Localidades API integration for `CODMUNOCOR`/`CODMUNRES`.
- Vitest unit test suite, CI workflow, and GitHub Pages deployment workflow.
