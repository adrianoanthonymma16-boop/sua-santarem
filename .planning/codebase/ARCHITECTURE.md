<!-- refreshed: 2026-12-23 -->
# Architecture

**Analysis Date:** 2026-12-23

## System Overview

```text
┌─────────────────────────────────────────────────────────────┐
│                    Browser (pt-BR)                           │
│  `index.html` (#root, meta viewport, favicon)                │
└─────────────────────────┬───────────────────────────────────┘
                          │ module script
                          ▼
┌─────────────────────────────────────────────────────────────┐
│              Bootstrap / Theme Layer                         │
│  `src/main.tsx` — React 19 createRoot, StrictMode,           │
│  MUI ThemeProvider (Segoe UI font stack)                     │
│  `src/index.css` — CSS custom properties (light/dark/high    │
│  contrast via html[data-theme] / html[data-contrast])        │
└─────────────────────────┬───────────────────────────────────┘
                          │ renders
                          ▼
┌─────────────────────────────────────────────────────────────┐
│              App Shell (`src/App.tsx`)                       │
│  Renders <Header /> only — no router, no page layout yet     │
└─────────────────────────┬───────────────────────────────────┘
                          │ imports
                          ▼
┌─────────────────────────────────────────────────────────────┐
│        Header Feature (`src/assets/components/header.tsx`)   │
│  UtilityBar (contrast, font size A+/A-, dark switch, links)  │
│  Brand (logo `santaremLogo.png` + portal title)              │
│  Nav buttons (NAV_ITEMS → hash anchors)                      │
│  SearchBar (portal select + InputBase + Submit, no-op)      │
│  MobileMenu (MUI Drawer, right anchor, < lg breakpoint)      │
└─────────────────────────────────────────────────────────────┘
         │                              │
         ▼                              ▼
┌──────────────────────┐      ┌───────────────────────────────┐
│ Future body/content  │      │ Planned backend layer         │
│ `Body.tsx` (empty),  │      │ `src/backend/` (empty dir)    │
│ `src/backend/` empty │      │ not yet implemented           │
└──────────────────────┘      └───────────────────────────────┘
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

**Overall:** Single-page React SPA built with Vite, Material UI (MUI v9) for components and layout, plus CSS custom properties for accessible theming. Component code is concentrated in one feature file (header) with co-located sub-components.

**Key Characteristics:**
- **No routing**: Navigation items (`NAV_ITEMS` in `header.tsx`) are in-page hash anchors (`#prefeitura`, `#camara`, `#gastos`, `#transparencia`, `#legislacao`, `#sobre`) generated via a `slugify` helper; no `react-router` or other router installed.
- **No backend communication**: no `fetch`/axios/API client in `src/`; `src/backend/` is empty. `SearchBar` submit handler only calls `event.preventDefault()`.
- **Accessibility-first theming**: state in `Header` is mirrored onto `document.documentElement` (`dataset.theme = 'dark'|'light'`, `dataset.contrast = 'high'|'normal'`, `style.fontSize = 100 + fontStep*6.25 %`). `src/index.css` reacts with `html[data-theme='dark']` and `html[data-contrast='high']` token overrides.
- **Inline `sx` styling with MUI**: component styles are defined via MUI `sx` prop and module-level `as const` style objects (`CONTAINER_SX`, `utilityButtonSx`, `topLinkSx`, `navButtonSx`), referencing CSS variables (`var(--header-fg)`, etc.) rather than hardcoded theme palette colors.
- **Local state only**: four `useState` hooks in `Header` (`drawerOpen`, `dark`, `highContrast`, `fontStep`) + three `useEffect`s syncing to the DOM. No context, store, or persistence (state resets on reload).
- **Responsive breakpoints**: desktop nav at `lg` and up, hamburger + drawer below `lg`; utility bar links at `md` and up; search bar stacks column on `xs`.
- **Portuguese locale**: `<html lang="pt-BR">`, all UI labels and `aria-label`s in Portuguese.

## Layers

**Bootstrap / Configuration:**
- Purpose: Mount React, configure MUI theme and global CSS.
- Location: `src/main.tsx`, `src/index.css`, `index.html`, `vite.config.ts`
- Contains: React root creation, `createTheme`, global design tokens, reduced-motion media query.
- Depends on: `react`, `react-dom/client`, `@mui/material/styles`.
- Used by: The whole app.

**Application Shell:**
- Purpose: Top-level composition of page sections.
- Location: `src/App.tsx`
- Contains: `<Header />` only.
- Depends on: `src/assets/components/header.tsx`.
- Used by: `src/main.tsx`.

**Components (UI Feature):**
- Purpose: Render the site header and its sub-parts.
- Location: `src/assets/components/`
- Contains: `header.tsx` (including internal `UtilityBar`, `Brand`, `SearchBar`, `MobileMenu`), `Body.tsx` (empty), `santaremLogo.png`.
- Depends on: `@mui/material`, `@mui/icons-material`, `react`, local CSS variables from `src/index.css`.
- Used by: `src/App.tsx`.

**Backend (planned, empty):**
- Purpose: Intended location for backend/data logic.
- Location: `src/backend/`
- Contains: Nothing (empty directory).
- Depends on: N/A.
- Used by: N/A.

## Data Flow

### Theme / Accessibility Control Flow

1. User interacts with control in header (`UtilityBar` / `MobileMenu`) — e.g. dark `Switch`, `Alto Contraste` button, `A+`/`A-` buttons (`src/assets/components/header.tsx`).
2. Handler updates `Header` local state (`setDark`, `setHighContrast`, `setFontStep` via `handleFontChange` clamped to [-2, 2]).
3. `useEffect` hooks mirror state onto `<html>`: `dataset.theme`, `dataset.contrast`, `style.fontSize` (`src/assets/components/header.tsx`).
4. CSS variable overrides in `src/index.css` (`html[data-theme='dark']`, `html[data-contrast='high']`) restyle every element using `var(--*)` tokens; MUI styles reference those same variables.

### Primary Render Path

1. `index.html` loads `/src/main.tsx` as module script into `<div id="root">`.
2. `src/main.tsx` builds MUI theme and renders `<StrictMode><ThemeProvider><App /></ThemeProvider></StrictMode>`.
3. `src/App.tsx` renders `<Header />`.
4. `src/assets/components/header.tsx` renders `UtilityBar`, the gradient header row (`Brand`, desktop nav, mobile menu button), `SearchBar`, and `MobileMenu`.
5. Navigation clicks target hash anchors (`#<slug>`); targets for these anchors do not yet exist in the DOM.

### Search Flow

1. User selects portal (`todos`/`prefeitura`/`camara`/`gastos`) and types query in `SearchBar` (`src/assets/components/header.tsx`).
2. Submit triggers `handleSubmit` which only calls `event.preventDefault()`.
3. No query is routed, stored, or sent anywhere — flow terminates here.

**State Management:**
- Local component state only (`useState` in `Header`). No global store, context, reducers, URL-synced state, or persistence.

## Key Abstractions

**`NAV_ITEMS` + `slugify`:**
- Purpose: Single source of truth for main nav labels and hash-anchor ids.
- Examples: `src/assets/components/header.tsx`
- Pattern: `readonly NavItem[]` const array with optional `hasMenu` flag; `slugify` strips diacritics, lowercases.

**CSS variable token set:**
- Purpose: Theme surface (light/dark/high contrast) consumed by both MUI `sx` and raw CSS.
- Examples: `src/index.css` (`--header-bg`, `--accent`, `--surface`, `--focus-ring`, ...)
- Pattern: Mode overrides keyed off `html[data-theme]` / `html[data-contrast]`; components reference via `var(--token)` rather than palette colors.

**Shared `sx` style constants:**
- Purpose: Reusable MUI styling fragments defined once at module scope.
- Examples: `CONTAINER_SX`, `utilityButtonSx`, `topLinkSx`, `navButtonSx` in `src/assets/components/header.tsx`
- Pattern: `const x = {...} as const`, spread into `sx` props.

## Entry Points

**HTML Entry:**
- Location: `index.html`
- Triggers: Browser load / Vite dev server / `dist/index.html` build output
- Responsibilities: Document metadata (pt-BR, description, favicon), `#root` mount node, module script `src/main.tsx`.

**Application Entry:**
- Location: `src/main.tsx`
- Triggers: Loaded from `index.html`
- Responsibilities: Creates MUI theme, mounts `<App />` in `StrictMode` + `ThemeProvider`.

**App Root:**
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

**What happens:** Components live in `src/assets/components/` alongside the logo image (`src/assets/components/santaremLogo.png`).
**Why it's wrong:** `assets/` normally holds static/media imports; mixing app components there obscures where real UI/logic lives and leaves `src/` top level with only `App.tsx` and `main.tsx`.
**Do this instead:** Keep components in `src/components/` (or feature folders like `src/features/header/`) and move `santaremLogo.png` to `src/assets/` or `public/`. New pages/sections should not be added under `src/assets/components/`.

### Monolithic component file with nested sub-components

**What happens:** `src/assets/components/header.tsx` (~500 lines) defines `UtilityBar`, `Brand`, `SearchBar`, `MobileMenu`, and `Header`, plus shared style constants, in one file.
**Why it's wrong:** Grows unwieldy; hard to reuse `SearchBar` or `Brand` from future sections; violates react-refresh fast-refresh boundaries (multiple components per file).
**Do this instead:** Split into `src/components/header/Header.tsx`, `UtilityBar.tsx`, `Brand.tsx`, `SearchBar.tsx`, `MobileMenu.tsx`, with a barrel `index.ts` if desired. Follow the PascalCase filename of `Body.tsx` rather than lowercase `header.tsx`.

### Inconsistent filename casing

**What happens:** `header.tsx` (lowercase) vs `Body.tsx` (PascalCase); import in `App.tsx` is `./assets/components/header`.
**Why it's wrong:** Fails on case-sensitive filesystems when casing drifts, and breaks component naming conventions.
**Do this instead:** Use PascalCase for component files (`Header.tsx`) and update imports in `src/App.tsx`.

### Empty placeholder files/directories with no markers

**What happens:** `src/assets/components/Body.tsx` is 0 bytes; `src/backend/` is an empty directory.
**Why it's wrong:** Gives a false impression of implemented layers; empty files can break builds/imports if referenced without content, and empty dirs are not tracked by git.
**Do this instead:** Either implement them (e.g. `Body` section rendered from `App.tsx`) or remove them until needed. For backend, define a module stub with a real export when work begins.

### Resetting state on reload / direct DOM mutation

**What happens:** Dark mode, contrast and font size live only in `useState` and are written to `document.documentElement` in effects; they are lost on refresh.
**Why it's wrong:** Accessibility preferences don't persist; direct DOM writes bypass React's model.
**Do this instead:** Persist to `localStorage` and/or use a small theme context/hook (`useThemePreferences`) that owns DOM sync; initialize from `localStorage` or `prefers-color-scheme`.

## Error Handling

**Strategy:** None implemented. There is no error boundary, no API calls, and no `try/catch` in the codebase.

**Patterns:**
- `SearchBar` prevents default form submission only (`src/assets/components/header.tsx`).
- UI guards: font step clamped with `Math.max(-2, Math.min(2, ...))` and buttons disabled at bounds.

## Cross-Cutting Concerns

**Logging:** None.
**Validation:** None (form/search inputs validated nowhere; no schema library).
**Authentication:** None.
**Accessibility:** Strong focus — `aria-label`s on icon buttons/switches/inputs, `aria-pressed`, `aria-expanded`, `role="search"`, visible focus ring via `--focus-ring`, `prefers-reduced-motion` in `src/index.css`, high-contrast token theme.

---

*Architecture analysis: 2026-12-23*
