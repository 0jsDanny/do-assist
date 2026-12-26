# Contributing to `do-assist`

Contributions from developers, epidemiologists, and health professionals are welcome! Please read the [Code of Conduct](CODE_OF_CONDUCT.md) before opening an issue or pull request.

## Development Setup

```bash
npm install
npm run dev
```

## Verification

Before submitting a pull request, run:

```bash
npm test
npm run build
```

## Pull Request Guidelines

- Never commit real patient data (names, CPF, CNS, DO numbers, or identifiable cases). Always use synthetic clinical examples.
- When updating validation rules (`src/lib/simRules.ts`) or medical synonyms (`src/lib/cidSearch.ts`), cite the corresponding guideline (e.g., Manual de Instruções para o Preenchimento da Declaração de Óbito — MS/SVSA) and add unit tests in `src/lib/__tests__/sim.test.ts`.
- Commit messages follow Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`).
