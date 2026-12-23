# Technology Stack

**Analysis Date:** 2026-12-23

## Languages

**Primary:**
- TypeScript 6.0.3 (`~6.0.3`, via `package.json`) - All application source under `src/` (`.tsx` / `.ts`)
- CSS - Global design tokens and theme overrides in `src/index.css`; component styles via MUI `sx` prop

**Secondary:**
- HTML (`index.html`) - Static shell, `lang="pt-BR"`, meta description for "Sua Santarém — Transparência Legislativa"

## Runtime

**Environment:**
- Node.js v22.23.4 (observed on dev machine)
- Browser runtime: ES2023 target, DOM lib (`tsconfig.app.json`); no SSR/server runtime

**Package Manager:**
- npm 10.9.9
- Lockfile: present (`package-lock.json`, lockfileVersion 3)

## Frameworks

**Core:**
- React 19.3.1 (`react`, `react-dom`) - UI rendering, entry `src/main.tsx` via `createRoot`
- MUI (Material UI) 9.6.0 (`@mui/material`) - Component library used throughout `src/assets/components/header.tsx` (Box, Button, Container, Drawer, Switch, InputBase, Typography, List, etc.)
- Emotion 11 (`@emotion/react` 11.14.0, `@emotion/styled` 11.14.1) - Styling engine required by MUI; `createTheme` + `ThemeProvider` configured in `src/main.tsx`
- `@mui/icons-material` 9.6.0 - Icons (Menu, Search, DarkMode, LightMode, Contrast, AccessibilityNew, Close, ExpandMore)

**Testing:**
- Not detected (no test runner, no `*.test.*` / `*.spec.*` files)

**Build/Dev:**
- Vite 8.4.5 (`vite`) - Dev server and bundler; config `vite.config.ts` with only `@vitejs/plugin-react` 6.3.1
- TypeScript project references (`tsconfig.json` → `tsconfig.app.json`, `tsconfig.node.json`); build runs `tsc -b && vite build`
- ESLint 10.17.0 flat config in `eslint.config.js` with `@eslint/js`, `typescript-eslint` 8.76.0, `eslint-plugin-react-hooks` 7.1.1, `eslint-plugin-react-refresh` 0.5.8, `globals` 17.15.0

## Key Dependencies

**Critical:**
- `react` / `react-dom` 19.3.1 - Application shell
- `@mui/material` 9.6.0 + `@mui/icons-material` 9.6.0 - Entire UI component layer
- `@emotion/react` / `@emotion/styled` 11.x - Required peer deps for MUI styling

**Infrastructure:**
- None (no router, state manager, data fetching, or HTTP client installed). No `react-router`, no `axios`, no React Query.

## Configuration

**Environment:**
- No `.env*` files present; no `import.meta.env` usage detected. App is purely static/client-side.

**Build:**
- `vite.config.ts` - Minimal Vite config with React plugin
- `tsconfig.json` / `tsconfig.app.json` (`src`, `jsx: react-jsx`, `moduleResolution: bundler`, `verbatimModuleSyntax`, `erasableSyntaxOnly`) / `tsconfig.node.json`
- `eslint.config.js` - Flat ESLint config, ignores `dist`, browser globals, recommended TS + React Hooks + React Refresh rules
- `index.html` - Entry HTML loaded by Vite; `lang="pt-BR"`, references `/src/main.tsx`
- Generated output in `dist/` (`dist/index.html`, `dist/assets/index-*.js`, `dist/assets/index-*.css`, logo/image assets)

## Platform Requirements

**Development:**
- Node.js + npm (lockfile v3)
- `npm run dev` (Vite), `npm run build`, `npm run lint`, `npm run preview`

**Production:**
- Static hosting of the Vite `dist/` output (no server/backend component present; `src/backend/` directory exists but is empty)

---

*Stack analysis: 2026-12-23*
