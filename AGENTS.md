<!-- GSD:project-start source:PROJECT.md -->

## Project

**Sua Santarém**

Portal web de transparência legislativa de Santarém, com foco em dar ao cidadão acesso claro e rápido a dados públicos da Prefeitura, da Câmara, de gastos, da legislação e de informações institucionais. A interface é construída em Vite + React + TypeScript + Material UI, com identidade visual própria ("Sua Santarém — sua ferramenta de transparência legislativa") inspirada no portal oficial da prefeitura.

**Core Value:** Permitir que qualquer cidadão encontre e compreenda dados públicos de Santarém (gastos, legislação, Prefeitura e Câmara) por meio de uma interface acessível, rápida e integrada ao backend real — sem dados inventados no frontend.

### Constraints

- **Tech stack**: Vite 8 + React 19 + TypeScript + MUI 9 + @mui/icons-material — já instalado e validado no projeto.
- **Sem dados mockados**: nenhuma métrica, número ou conteúdo fictício no frontend — dados somente do backend real.
- **Backend separado**: integração via API a ser definida pelo usuário; frontend não implementa servidor.
- **Acessibilidade**: controles de alto contraste, modo escuro, ajuste de fonte e foco visível devem ser preservados.
- **Qualidade**: seguir regras globais do `AGENTS.md` (TypeScript, Reuse First, TDD, reviews antes de PR).

<!-- GSD:project-end -->

<!-- GSD:stack-start source:codebase/STACK.md -->

## Technology Stack

## Languages

- TypeScript 6.0.3 (`~6.0.3`, via `package.json`) - All application source under `src/` (`.tsx` / `.ts`)
- CSS - Global design tokens and theme overrides in `src/index.css`; component styles via MUI `sx` prop
- HTML (`index.html`) - Static shell, `lang="pt-BR"`, meta description for "Sua Santarém — Transparência Legislativa"

## Runtime

- Node.js v22.23.4 (observed on dev machine)
- Browser runtime: ES2023 target, DOM lib (`tsconfig.app.json`); no SSR/server runtime
- npm 10.9.9
- Lockfile: present (`package-lock.json`, lockfileVersion 3)

## Frameworks

- React 19.3.1 (`react`, `react-dom`) - UI rendering, entry `src/main.tsx` via `createRoot`
- MUI (Material UI) 9.6.0 (`@mui/material`) - Component library used throughout `src/assets/components/header.tsx` (Box, Button, Container, Drawer, Switch, InputBase, Typography, List, etc.)
- Emotion 11 (`@emotion/react` 11.14.0, `@emotion/styled` 11.14.1) - Styling engine required by MUI; `createTheme` + `ThemeProvider` configured in `src/main.tsx`
- `@mui/icons-material` 9.6.0 - Icons (Menu, Search, DarkMode, LightMode, Contrast, AccessibilityNew, Close, ExpandMore)
- Not detected (no test runner, no `*.test.*` / `*.spec.*` files)
- Vite 8.4.5 (`vite`) - Dev server and bundler; config `vite.config.ts` with only `@vitejs/plugin-react` 6.3.1
- TypeScript project references (`tsconfig.json` → `tsconfig.app.json`, `tsconfig.node.json`); build runs `tsc -b && vite build`
- ESLint 10.17.0 flat config in `eslint.config.js` with `@eslint/js`, `typescript-eslint` 8.76.0, `eslint-plugin-react-hooks` 7.1.1, `eslint-plugin-react-refresh` 0.5.8, `globals` 17.15.0

## Key Dependencies

- `react` / `react-dom` 19.3.1 - Application shell
- `@mui/material` 9.6.0 + `@mui/icons-material` 9.6.0 - Entire UI component layer
- `@emotion/react` / `@emotion/styled` 11.x - Required peer deps for MUI styling
- None (no router, state manager, data fetching, or HTTP client installed). No `react-router`, no `axios`, no React Query.

## Configuration

- No `.env*` files present; no `import.meta.env` usage detected. App is purely static/client-side.
- `vite.config.ts` - Minimal Vite config with React plugin
- `tsconfig.json` / `tsconfig.app.json` (`src`, `jsx: react-jsx`, `moduleResolution: bundler`, `verbatimModuleSyntax`, `erasableSyntaxOnly`) / `tsconfig.node.json`
- `eslint.config.js` - Flat ESLint config, ignores `dist`, browser globals, recommended TS + React Hooks + React Refresh rules
- `index.html` - Entry HTML loaded by Vite; `lang="pt-BR"`, references `/src/main.tsx`
- Generated output in `dist/` (`dist/index.html`, `dist/assets/index-*.js`, `dist/assets/index-*.css`, logo/image assets)

## Platform Requirements

- Node.js + npm (lockfile v3)
- `npm run dev` (Vite), `npm run build`, `npm run lint`, `npm run preview`
- Static hosting of the Vite `dist/` output (no server/backend component present; `src/backend/` directory exists but is empty)

<!-- GSD:stack-end -->

<!-- GSD:conventions-start source:CONVENTIONS.md -->

## Conventions

## Naming Patterns

- Components live in `src/assets/components/` and are named in lowercase (`header.tsx`) or PascalCase (`Body.tsx`). **Inconsistency observed** — prefer PascalCase to match its exported symbol, e.g. `Header.tsx` (currently `header.tsx`).
- Entry points are lowercase: `src/main.tsx`, `src/App.tsx` (App is PascalCase because Vite scaffolded it).
- CSS is `src/index.css` (kebab/lowercase).
- Static assets colocated with components: `src/assets/components/santaremLogo.png`.
- React components: PascalCase (`Header`, `UtilityBar`, `Brand`, `SearchBar`, `MobileMenu` in `src/assets/components/header.tsx`).
- Helper functions and event handlers: camelCase (`slugify`, `handleFontChange`, `handleSubmit` in `src/assets/components/header.tsx`).
- State setters follow `setX` (`setDark`, `setHighContrast`, `setFontStep`, `setDrawerOpen`).
- Props callbacks are prefixed `on` (`onToggleDark`, `onToggleContrast`, `onChangeFont`, `onClose`).
- Module-level constants are SCREAMING_SNAKE_CASE when arrays/primitives (`NAV_ITEMS`, `CONTAINER_SX`) and camelCase for style objects (`utilityButtonSx`, `topLinkSx`, `navButtonSx`). Both patterns coexist in `src/assets/components/header.tsx`.
- MUI `sx` objects shared across elements are defined at module scope and suffixed `Sx` with `as const`.
- Inline object types in prop signatures (`{ dark: boolean; highContrast: boolean; ... }`) for small subcomponents.
- Named `type` aliases for data shapes (`type NavItem = { label: string; hasMenu?: boolean };` in `src/assets/components/header.tsx`).
- Type-only imports use `type` keyword: `import { useEffect, useState, type FormEvent } from 'react';` (required by `verbatimModuleSyntax: true`).

## Code Style

- No Prettier config or `.editorconfig` present. Style observed in source:
- ESLint flat config in `eslint.config.js`.
- Ignores `dist`.
- Applies to `**/*.{ts,tsx}`: `js.configs.recommended`, `tseslint.configs.recommended`, `react-hooks` flat recommended, `react-refresh` vite preset.
- Browser globals enabled.
- TypeScript compiler enforces `noUnusedLocals`, `noUnusedParameters`, `erasableSyntaxOnly`, `noFallthroughCasesInSwitch` (`tsconfig.app.json`). No `strict: true` explicitly set.

## Import Organization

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

- No error handling yet — application is static UI with no network calls or async logic.
- Form submission prevents default only (`handleSubmit` in `src/assets/components/header.tsx`).
- No try/catch, error boundaries, or validation helpers present.
- **Convention to follow when adding logic:** add explicit guards/validation at boundaries and avoid silent `catch` blocks; introduce an error boundary at `src/main.tsx` when data fetching is added.

## Component Design

- Subcomponents are defined in the same file as plain `function Name()` declarations above the main export.
- Main component exported as named export: `export { Header };` in `src/assets/components/header.tsx`.
- `App` uses `export default App` in `src/App.tsx`.
- Props typed inline in the destructured parameter.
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

<!-- GSD:conventions-end -->

<!-- GSD:architecture-start source:ARCHITECTURE.md -->

## Architecture

## System Overview

```text

```

## Component Responsibilities

| Component | Responsibility | File |
|-----------|----------------|------|
| Entry bootstrap | Mount React tree into `#root`, wrap app in MUI `ThemeProvider` with custom typography | `src/main.tsx` |
| HTML shell | Page metadata (pt-BR lang, description, title "Sua Santarém — Transparência Legislativa"), `#root`, favicon, loads `src/main.tsx` | `index.html` |
| App shell | Top-level component; currently renders only `<Header />` | `src/App.tsx` |
| `Header` (default/named export `Header`) | Owns all UI state (drawer open, dark mode, high contrast, font step) and composes sub-components | `src/assets/components/header.tsx` |
| `UtilityBar` | Top strip: institutional links, contrast toggle, font size A+/A- (clamped -2..2), dark mode switch, accessibility link | `src/assets/components/header.tsx` |
| `Brand` | Logo (`santaremLogo.png`) + portal title block linking to `/` | `src/assets/components/header.tsx` |
| `SearchBar` | Portal selector (`todos`/`prefeitura`/`camara`/`gastos`), search input, submit button; `onSubmit` is currently a no-op `preventDefault` | `src/assets/components/header.tsx` |
| `MobileMenu` | MUI `Drawer` right-anchored mobile navigation + dark mode switch | `src/assets/components/header.tsx` |
| `Body` | Placeholder component file, currently empty (0 bytes) | `src/assets/components/Body.tsx` |
| Theme tokens | All color/spacing variables for light, dark, high-contrast modes, reduced-motion handling, focus ring | `src/index.css` |
| Backend layer | Empty directory intended for backend logic; no files | `src/backend/` |

## Pattern Overview

- **No routing**: Navigation items (`NAV_ITEMS` in `header.tsx`) are in-page hash anchors (`#prefeitura`, `#camara`, `#gastos`, `#transparencia`, `#legislacao`, `#sobre`) generated via a `slugify` helper; no `react-router` or other router installed.
- **No backend communication**: no `fetch`/axios/API client in `src/`; `src/backend/` is empty. `SearchBar` submit handler only calls `event.preventDefault()`.
- **Accessibility-first theming**: state in `Header` is mirrored onto `document.documentElement` (`dataset.theme = 'dark'|'light'`, `dataset.contrast = 'high'|'normal'`, `style.fontSize = 100 + fontStep*6.25 %`). `src/index.css` reacts with `html[data-theme='dark']` and `html[data-contrast='high']` token overrides.
- **Inline `sx` styling with MUI**: component styles are defined via MUI `sx` prop and module-level `as const` style objects (`CONTAINER_SX`, `utilityButtonSx`, `topLinkSx`, `navButtonSx`), referencing CSS variables (`var(--header-fg)`, etc.) rather than hardcoded theme palette colors.
- **Local state only**: four `useState` hooks in `Header` (`drawerOpen`, `dark`, `highContrast`, `fontStep`) + three `useEffect`s syncing to the DOM. No context, store, or persistence (state resets on reload).
- **Responsive breakpoints**: desktop nav at `lg` and up, hamburger + drawer below `lg`; utility bar links at `md` and up; search bar stacks column on `xs`.
- **Portuguese locale**: `<html lang="pt-BR">`, all UI labels and `aria-label`s in Portuguese.

## Layers

- Purpose: Mount React, configure MUI theme and global CSS.
- Location: `src/main.tsx`, `src/index.css`, `index.html`, `vite.config.ts`
- Contains: React root creation, `createTheme`, global design tokens, reduced-motion media query.
- Depends on: `react`, `react-dom/client`, `@mui/material/styles`.
- Used by: The whole app.
- Purpose: Top-level composition of page sections.
- Location: `src/App.tsx`
- Contains: `<Header />` only.
- Depends on: `src/assets/components/header.tsx`.
- Used by: `src/main.tsx`.
- Purpose: Render the site header and its sub-parts.
- Location: `src/assets/components/`
- Contains: `header.tsx` (including internal `UtilityBar`, `Brand`, `SearchBar`, `MobileMenu`), `Body.tsx` (empty), `santaremLogo.png`.
- Depends on: `@mui/material`, `@mui/icons-material`, `react`, local CSS variables from `src/index.css`.
- Used by: `src/App.tsx`.
- Purpose: Intended location for backend/data logic.
- Location: `src/backend/`
- Contains: Nothing (empty directory).
- Depends on: N/A.
- Used by: N/A.

## Data Flow

### Theme / Accessibility Control Flow

### Primary Render Path

### Search Flow

- Local component state only (`useState` in `Header`). No global store, context, reducers, URL-synced state, or persistence.

## Key Abstractions

- Purpose: Single source of truth for main nav labels and hash-anchor ids.
- Examples: `src/assets/components/header.tsx`
- Pattern: `readonly NavItem[]` const array with optional `hasMenu` flag; `slugify` strips diacritics, lowercases.
- Purpose: Theme surface (light/dark/high contrast) consumed by both MUI `sx` and raw CSS.
- Examples: `src/index.css` (`--header-bg`, `--accent`, `--surface`, `--focus-ring`, ...)
- Pattern: Mode overrides keyed off `html[data-theme]` / `html[data-contrast]`; components reference via `var(--token)` rather than palette colors.
- Purpose: Reusable MUI styling fragments defined once at module scope.
- Examples: `CONTAINER_SX`, `utilityButtonSx`, `topLinkSx`, `navButtonSx` in `src/assets/components/header.tsx`
- Pattern: `const x = {...} as const`, spread into `sx` props.

## Entry Points

- Location: `index.html`
- Triggers: Browser load / Vite dev server / `dist/index.html` build output
- Responsibilities: Document metadata (pt-BR, description, favicon), `#root` mount node, module script `src/main.tsx`.
- Location: `src/main.tsx`
- Triggers: Loaded from `index.html`
- Responsibilities: Creates MUI theme, mounts `<App />` in `StrictMode` + `ThemeProvider`.
- Location: `src/App.tsx`
- Triggers: Rendered by `src/main.tsx`
- Responsibilities: Renders `<Header />`.

## Architectural Constraints

- **Threading:** Browser single-threaded event loop; React 19 render cycle; no web workers or async data fetching.
- **Global state:** DOM `<html>` element mutated globally (`dataset.theme`, `dataset.contrast`, `style.fontSize`) from `Header` effects — the only cross-component "state".
- **Circular imports:** None. Import graph is strictly `main.tsx → App.tsx → assets/components/header.tsx`.
- **Bundle/toolchain:** Vite 8 + `@vitejs/plugin-react`; TypeScript 6 with project references (`tsconfig.json` → `tsconfig.app.json` for `src`, `tsconfig.node.json` for `vite.config.ts`); `jsx: react-jsx`; strict-ish lint flags (`noUnusedLocals`, `noUnusedParameters`, `erasableSyntaxOnly`). Note `strict` is not enabled in `tsconfig.app.json`.
- **Module syntax:** ESM (`"type": "module"`), `verbatimModuleSyntax: true` (type-only imports must use `type`).
- **No test tooling installed** (no vitest/jest config or test files).
- **No path aliases** configured in tsconfig/vite; imports are relative.

## Anti-Patterns

### Feature modules placed under `src/assets/`

### Monolithic component file with nested sub-components

### Inconsistent filename casing

### Empty placeholder files/directories with no markers

### Resetting state on reload / direct DOM mutation

## Error Handling

- `SearchBar` prevents default form submission only (`src/assets/components/header.tsx`).
- UI guards: font step clamped with `Math.max(-2, Math.min(2, ...))` and buttons disabled at bounds.

## Cross-Cutting Concerns

<!-- GSD:architecture-end -->

<!-- GSD:skills-start source:skills/ -->

## Project Skills

No project skills found. Add skills to any of: `.claude/skills/`, `.agents/skills/`, `.cursor/skills/`, `.github/skills/`, or `.codex/skills/` with a `SKILL.md` index file.
<!-- GSD:skills-end -->

<!-- GSD:workflow-start source:GSD defaults -->

## GSD Workflow Enforcement

Before using Edit, Write, or other file-changing tools, start work through a GSD command so planning artifacts and execution context stay in sync.

Use these entry points:

- `/gsd-quick` for small fixes, doc updates, and ad-hoc tasks
- `/gsd-debug` for investigation and bug fixing
- `/gsd-execute-phase` for planned phase work

Do not make direct repo edits outside a GSD workflow unless the user explicitly asks to bypass it.
<!-- GSD:workflow-end -->

<!-- GSD:profile-start -->

## Developer Profile

> Profile not yet configured. Run `/gsd-profile-user` to generate your developer profile.
> This section is managed by `generate-claude-profile` -- do not edit manually.
<!-- GSD:profile-end -->
