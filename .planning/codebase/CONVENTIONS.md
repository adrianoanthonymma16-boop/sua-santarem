# Coding Conventions

**Analysis Date:** 2026-12-23

## Naming Patterns

**Files:**
- Components live in `src/assets/components/` and are named in lowercase (`header.tsx`) or PascalCase (`Body.tsx`). **Inconsistency observed** — prefer PascalCase to match its exported symbol, e.g. `Header.tsx` (currently `header.tsx`).
- Entry points are lowercase: `src/main.tsx`, `src/App.tsx` (App is PascalCase because Vite scaffolded it).
- CSS is `src/index.css` (kebab/lowercase).
- Static assets colocated with components: `src/assets/components/santaremLogo.png`.

**Functions:**
- React components: PascalCase (`Header`, `UtilityBar`, `Brand`, `SearchBar`, `MobileMenu` in `src/assets/components/header.tsx`).
- Helper functions and event handlers: camelCase (`slugify`, `handleFontChange`, `handleSubmit` in `src/assets/components/header.tsx`).
- State setters follow `setX` (`setDark`, `setHighContrast`, `setFontStep`, `setDrawerOpen`).
- Props callbacks are prefixed `on` (`onToggleDark`, `onToggleContrast`, `onChangeFont`, `onClose`).

**Variables:**
- Module-level constants are SCREAMING_SNAKE_CASE when arrays/primitives (`NAV_ITEMS`, `CONTAINER_SX`) and camelCase for style objects (`utilityButtonSx`, `topLinkSx`, `navButtonSx`). Both patterns coexist in `src/assets/components/header.tsx`.
- MUI `sx` objects shared across elements are defined at module scope and suffixed `Sx` with `as const`.

**Types:**
- Inline object types in prop signatures (`{ dark: boolean; highContrast: boolean; ... }`) for small subcomponents.
- Named `type` aliases for data shapes (`type NavItem = { label: string; hasMenu?: boolean };` in `src/assets/components/header.tsx`).
- Type-only imports use `type` keyword: `import { useEffect, useState, type FormEvent } from 'react';` (required by `verbatimModuleSyntax: true`).

## Code Style

**Formatting:**
- No Prettier config or `.editorconfig` present. Style observed in source:
  - 2-space indentation
  - Single quotes for strings (`'react'`, `'./assets/components/header'`)
  - Semicolons required
  - Trailing commas in multiline calls/objects (`main.tsx`)
  - JSX attributes double-quoted (`component="a"`, `aria-label="Abrir menu"`)

**Linting:**
- ESLint flat config in `eslint.config.js`.
- Ignores `dist`.
- Applies to `**/*.{ts,tsx}`: `js.configs.recommended`, `tseslint.configs.recommended`, `react-hooks` flat recommended, `react-refresh` vite preset.
- Browser globals enabled.
- TypeScript compiler enforces `noUnusedLocals`, `noUnusedParameters`, `erasableSyntaxOnly`, `noFallthroughCasesInSwitch` (`tsconfig.app.json`). No `strict: true` explicitly set.

**Run commands (`package.json`):**
```bash
npm run lint   # eslint .
npm run build  # tsc -b && vite build
```

## Import Organization

**Order observed (`src/main.tsx`, `src/assets/components/header.tsx`):**
1. React / hooks (`react`, `react-dom/client`)
2. Third-party UI library imports (MUI: `@mui/material/*`, `@mui/icons-material/*`)
3. Local relative imports (`./App.tsx`, `./assets/components/header`, `./santaremLogo.png`)
4. Side-effect CSS import last (`import './index.css';`)

**Import style:**
- MUI components are imported via deep path per component (`import Box from '@mui/material/Box';`), not barrel `@mui/material`.
- Path aliases: none configured. All imports are relative (e.g. `./assets/components/header`).

## Styling Conventions

- **Theming via CSS custom properties** defined on `:root` and overridden by `html[data-theme='dark']` and `html[data-contrast='high']` in `src/index.css`.
- **MUI `sx` prop** is the primary styling mechanism; color values reference CSS vars (`color: 'var(--header-fg)'`, `bgcolor: 'var(--header-panel)'`).
- **Theme state applied via `document.documentElement` dataset** in `useEffect` hooks (`dataset.theme`, `dataset.contrast`, `style.fontSize`) in `src/assets/components/header.tsx`.
- Root MUI theme created in `src/main.tsx` with `createTheme` and provided through `ThemeProvider`.
- Responsive values use object breakpoint syntax: `px: { xs: 2, md: 4 }`.
- Transitions specify explicit `transitionProperty` (`'background-color, color'`) — never `transition: all`.
- `@media (prefers-reduced-motion: reduce)` handling exists in `src/index.css`.

## Accessibility Patterns

- Interactive controls get Portuguese `aria-label` (e.g. `aria-label="Abrir menu"`, `aria-label="Alternar modo escuro"`).
- State exposed with `aria-pressed`, `aria-expanded`.
- MUI `slotProps` used to pass attributes into inner inputs (`slotProps={{ input: { 'aria-label': ... } }}`).
- Semantic elements via `component` prop (`component="nav"`, `component="header"`, `component="form"`, `component="a"`).
- Focus-visible outlines defined globally in `src/index.css`.

## Error Handling

**Patterns:**
- No error handling yet — application is static UI with no network calls or async logic.
- Form submission prevents default only (`handleSubmit` in `src/assets/components/header.tsx`).
- No try/catch, error boundaries, or validation helpers present.
- **Convention to follow when adding logic:** add explicit guards/validation at boundaries and avoid silent `catch` blocks; introduce an error boundary at `src/main.tsx` when data fetching is added.

## Component Design

**Size:** `src/assets/components/header.tsx` is 624 lines with 4 internal subcomponents. Prefer extracting subcomponents into their own files under `src/assets/components/` when a file exceeds ~200–300 lines.

**Structure:**
- Subcomponents are defined in the same file as plain `function Name()` declarations above the main export.
- Main component exported as named export: `export { Header };` in `src/assets/components/header.tsx`.
- `App` uses `export default App` in `src/App.tsx`.
- Props typed inline in the destructured parameter.

**Hooks:**
- Hooks called unconditionally at top of component.
- State updates use functional form for toggles: `setDark((value) => !value)`.
- Derived clamping done in handler: `Math.max(-2, Math.min(2, current + delta))`.

## Comments

- Sparse; no JSDoc/TSDoc in source files.
- Comments only for config sections (`/* Bundler mode */`, `/* Linting */` in tsconfig files) and scaffold URLs (`// https://vite.dev/config/`).
- Code should be self-describing via naming; comment only non-obvious constraints.

## Language

- Identifiers, types, and code are in English.
- User-facing strings and ARIA labels are in Brazilian Portuguese (`'Abrir menu'`, `'Pesquisar'`, `'Mapa do Site'`).

---

*Convention analysis: 2026-12-23*
