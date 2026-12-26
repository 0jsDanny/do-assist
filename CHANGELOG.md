# Changelog

All notable changes to `do-assist` will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-12-26

### Added
- Offline DATASUS `CID10CSV.zip` build script (`scripts/build_cid10_dataset.py`) producing 12,451 official subcategories (`public/data/cid10.json`).
- Fast PT-BR clinical search engine with medical acronyms/synonyms, sex-restriction demotion, and `CAUSAOBITO`/`GARBAGE_CODES` tagging (`src/lib/cidSearch.ts`).
- Adaptive DO form (`Bloco I/II`, `Bloco IV` fetal/<1 ano, `MIF 10–49 anos`, `Bloco VII` causas externas) and dual-mode `Bloco V` (Direct DO order & Guided chronological order).
- Real-time deterministic validation engine and quality score panel (`src/lib/simRules.ts`).
- Printable DO verification mirror (`@media print`) and SIM-schema JSON export (`src/lib/simExport.ts`).
- Optional IBGE Localidades API integration for `CODMUNOCOR`/`CODMUNRES`.
- Vitest unit test suite, CI workflow, and GitHub Pages deployment workflow.
