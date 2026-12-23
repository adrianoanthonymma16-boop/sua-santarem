# Codebase Structure

**Analysis Date:** 2026-12-23

## Directory Layout

```
meu-projeto/
├── index.html                 # Vite HTML entry (pt-BR, #root, loads src/main.tsx)
├── package.json               # Scripts + deps (React 19, MUI 9, Vite 8, TS 6)
├── package-lock.json          # npm lockfile
├── vite.config.ts             # Vite config (react plugin)
├── tsconfig.json              # Project references root
├── tsconfig.app.json          # App TS config (src/, es2023, bundler resolution)
├── tsconfig.node.json         # Node TS config (vite.config.ts)
├── eslint.config.js           # Flat ESLint config (js, tseslint, react-hooks, react-refresh)
├── README.md                  # Vite template README (not project-specific)
├── .gitignore                 # Ignores node_modules, dist, logs, editor dirs
├── public/                    # Static files copied as-is to build root
│   ├── favicon.svg
│   └── icons.svg
├── src/                       # Application source
│   ├── main.tsx               # Entry: React root + MUI ThemeProvider
│   ├── App.tsx                # Root component: renders <Header />
│   ├── index.css              # Global CSS: theme tokens, base styles, reduced motion
│   ├── assets/
│   │   └── components/
│   │       ├── header.tsx     # Header feature (UtilityBar, Brand, SearchBar, MobileMenu, Header)
│   │       ├── Body.tsx       # Empty placeholder file (0 bytes)
│   │       └── santaremLogo.png  # Header logo image
│   └── backend/               # Empty directory (planned backend layer)
└── dist/                      # Build output (generated, gitignored)
```

## Directory Purposes

**`src/`:**
- Purpose: All application TypeScript/React source.
- Contains: `main.tsx`, `App.tsx`, `index.css`, `assets/`, `backend/`.
- Key files: `src/main.tsx`, `src/App.tsx`, `src/index.css`.

**`src/assets/components/`:**
- Purpose: Currently the only location for UI components (and one image).
- Contains: `header.tsx` (all header sub-components in one file), `Body.tsx` (empty), `santaremLogo.png`.
- Key files: `src/assets/components/header.tsx`.

**`src/backend/`:**
- Purpose: Placeholder for backend/data-access code; contains no files.
- Contains: Nothing.
- Key files: None.

**`public/`:**
- Purpose: Vite static assets served at root without processing.
- Contains: `favicon.svg`, `icons.svg`.
- Key files: `public/favicon.svg` (referenced by `index.html`).

**`dist/`:**
- Purpose: Generated production build output from `npm run build`.
- Contains: `index.html`, `favicon.svg`, `icons.svg`, `assets/` (hashed JS/CSS).
- Key files: Generated only — do not edit; ignored by git (`.gitignore`) and ESLint (`globalIgnores(['dist'])`).

## Key File Locations

**Entry Points:**
- `index.html`: HTML document shell and script tag for `/src/main.tsx`.
- `src/main.tsx`: React root mount, MUI theme definition (Segoe UI font stack), `ThemeProvider` + `StrictMode`.
- `src/App.tsx`: Renders `<Header />`; place future page sections here.

**Configuration:**
- `vite.config.ts`: Vite plugins (`@vitejs/plugin-react`).
- `tsconfig.json` / `tsconfig.app.json` / `tsconfig.node.json`: TypeScript project references.
- `eslint.config.js`: Flat ESLint config for `**/*.{ts,tsx}`.
- `package.json`: Scripts `dev`, `build` (`tsc -b && vite build`), `lint`, `preview`.

**Core Logic:**
- `src/assets/components/header.tsx`: All header markup, state, styles, navigation data (`NAV_ITEMS`), search bar, mobile drawer.
- `src/index.css`: Theme tokens for light (`:root`), dark (`html[data-theme='dark']`), high contrast (`html[data-contrast='high']`); base reset; focus-visible ring; reduced-motion override.

**Static Assets:**
- `public/favicon.svg`: Favicon referenced from `index.html`.
- `public/icons.svg`: Icon sprite/asset served at `/icons.svg`.
- `src/assets/components/santaremLogo.png`: Imported in `header.tsx` and bundled by Vite.

**Testing:**
- Not present. No test files, test runner, or test config exist in the repo.

## Naming Conventions

**Files:**
- Components: PascalCase intended (`Body.tsx`), but current header uses lowercase `header.tsx`. New components should use PascalCase (e.g. `SearchBar.tsx`, `Footer.tsx`).
- Entry/config: lowercase (`main.tsx`, `index.css`, `vite.config.ts`).
- Images: camelCase (`santaremLogo.png`).
- No barrel `index.ts` files currently.

**Directories:**
- lowercase singular: `assets`, `components`, `backend`.
- No naming consistency between `assets/components` (components inside assets) and the conceptually parallel `backend/`.

**Symbols (from `header.tsx`):**
- Components: PascalCase (`Header`, `UtilityBar`, `Brand`, `SearchBar`, `MobileMenu`).
- Constants: SCREAMING_SNAKE_CASE for data (`NAV_ITEMS`), PascalCase/`SNAKE_CASE` mix for style constants (`CONTAINER_SX`, `utilityButtonSx`, `topLinkSx`, `navButtonSx`).
- Helpers/types: camelCase/PascalCase (`slugify`, `NavItem`).

## Where to Add New Code

**New Feature / Page Section (e.g. body content, footer, hero):**
- Primary code: create `src/assets/components/<SectionName>.tsx` (or better, introduce `src/components/<SectionName>.tsx`) and render it from `src/App.tsx`.
- The empty `src/assets/components/Body.tsx` is the intended slot for below-header content — populate it or replace it with section components.
- Navigation targets for `#prefeitura`, `#camara`, `#gastos`, `#transparencia`, `#legislacao`, `#sobre`, `#acessibilidade`, `#mapa-do-site`, `#dados-abertos` do not exist yet; add elements with matching `id` attributes.

**New Component/Module:**
- Implementation: `src/assets/components/<ComponentName>.tsx` (follow existing layout until `src/components/` is introduced).
- Use MUI components (`@mui/material`) and reference CSS variables from `src/index.css` (`var(--header-fg)`, `var(--accent)`, etc.) so light/dark/high-contrast modes keep working.
- Add new color tokens as additional custom properties under `:root`, `html[data-theme='dark']`, and `html[data-contrast='high']` in `src/index.css` rather than hardcoding hex values in components.
- Add MUI icons from `@mui/icons-material`.

**Backend / Data Access:**
- Placeholder directory: `src/backend/` (currently empty). When adding API clients or data logic, create files there (e.g. `src/backend/api.ts`) and import from components; no HTTP library is installed yet.

**Utilities:**
- Shared helpers: no dedicated location yet; either add `src/utils/` (new) or colocate in component file (`slugify` currently lives in `header.tsx` and should be extracted if reused).
- Shared types: colocate or add `src/types/`.

**Global Styles / Theming:**
- Design tokens and global rules: `src/index.css`.
- MUI theme configuration: `src/main.tsx` (`createTheme` call).

**Tests (when introduced):**
- No convention exists; if Vitest is added, co-locate as `src/**/*.test.tsx` alongside components.

## Special Directories

**`dist/`:**
- Purpose: Vite build output.
- Generated: Yes (by `npm run build`).
- Committed: No (listed in `.gitignore`; ignored by ESLint).

**`public/`:**
- Purpose: Unprocessed static assets copied to build root.
- Generated: No.
- Committed: Yes.

**`node_modules/`:**
- Purpose: npm dependencies.
- Generated: Yes.
- Committed: No.

**`src/backend/`:**
- Purpose: Reserved for backend layer.
- Generated: No.
- Committed: No (empty directories are not tracked by git).

**`.planning/`:**
- Purpose: GSD planning documents (this map lives in `.planning/codebase/`).
- Generated: By planning tooling.
- Committed: Per GSD workflow (not in `.gitignore`).

---

*Structure analysis: 2026-12-23*
