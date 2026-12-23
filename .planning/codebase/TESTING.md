# Testing Patterns

**Analysis Date:** 2026-12-23

## Test Framework

**Runner:**
- Not detected. No `vitest.config.*`, `jest.config.*`, or test dependencies in `package.json`.

**Assertion Library:**
- Not detected.

**Available Scripts (`package.json`):**
```bash
npm run dev       # vite dev server
npm run build     # tsc -b && vite build
npm run lint      # eslint .
npm run preview   # vite preview
```

There is no `test` script.

## Test File Organization

**Location:**
- No test files exist in `src/`. No `*.test.*` or `*.spec.*` files anywhere outside `node_modules`.

**Naming:**
- Not established.

**Structure:**
```
src/
├── App.tsx
├── main.tsx
├── index.css
├── backend/                # empty directory
└── assets/
    └── components/
        ├── Body.tsx        # empty file
        ├── header.tsx      # 624 lines, all UI logic
        └── santaremLogo.png
```

## Coverage

**Requirements:** None enforced.

**View Coverage:**
- Not applicable — no test runner configured.

## Test Types

**Unit Tests:** None present.

**Integration Tests:** None present.

**E2E Tests:** None present.

## Missing Test Infrastructure

- No test runner installed (`vitest` is the natural fit for a Vite + React + TypeScript project via `vite.config.ts`).
- No DOM testing library (`@testing-library/react`, `@testing-library/jest-dom`, `jsdom`), so components have no automated verification.
- No MSW or mocking setup; no network layer exists yet (`src/backend/` is empty).
- No CI configuration or pre-commit hooks in the repository.

## Recommended Setup (when tests are added)

**Runner:** `vitest` with `jsdom` environment, configured by adding a `test` block to `vite.config.ts` (or `vitest.config.ts`).

**Component testing:** `@testing-library/react` with queries by role/label (ARIA labels are already present in `src/assets/components/header.tsx`, e.g. `aria-label="Abrir menu"`, `aria-label="Alternar modo escuro"`).

**Highest-value first targets:**
- `Header` theme/contrast/font controls in `src/assets/components/header.tsx`: verify `document.documentElement.dataset.theme`, `dataset.contrast`, and `style.fontSize` after interaction.
- `handleFontChange` clamping to `-2..2` and disabled state at bounds (`A+` / `A-` buttons).
- `slugify` output used for nav hrefs (`#prefeitura`, `#camara`, ...).
- Mobile menu open/close and `aria-expanded` state.

**Mocking guidance:**
- DOM globals only; no network mocking needed until `src/backend/` gains implementation.
- Toast/console side effects should not be mocked; assert on DOM state.

## Coverage Gaps

- All of `src/assets/components/header.tsx` (624 lines) is untested.
- `src/App.tsx` and `src/main.tsx` have no smoke tests.
- `src/assets/components/Body.tsx` is an empty placeholder file (0 lines) — delete or implement.

---

*Testing analysis: 2026-12-23*
