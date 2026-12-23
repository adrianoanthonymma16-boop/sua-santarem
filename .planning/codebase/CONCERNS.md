# Codebase Concerns

**Analysis Date:** 2026-12-23

## Tech Debt

**Monolithic header component:**
- Issue: A single 624-line file mixes five distinct UI regions (utility bar, brand lockup, search form, desktop nav, mobile drawer) plus all styling, icons, navigation data, and theme state. Helper subcomponents are defined in the same file and re-created from module scope only for three constants.
- Files: `src/assets/components/header.tsx` (lines 1–624), `src/assets/components/Body.tsx` (0 bytes, empty placeholder)
- Impact: Any change to the header requires navigating one large file; components cannot be reused or tested independently; the empty `Body.tsx` signals an unfinished page shell.
- Fix approach: Split into `src/components/header/` with `Header.tsx`, `UtilityBar.tsx`, `Brand.tsx`, `SearchBar.tsx`, `MobileMenu.tsx`, `navItems.ts`, and `headerStyles.ts`. Delete or implement `Body.tsx`.

**Non-standard directory/naming conventions:**
- Issue: React components live under `src/assets/components/` (assets is intended for static files like images), and the component file is lowercase `header.tsx` while the exported component is PascalCase `Header`.
- Files: `src/assets/components/header.tsx`, `src/assets/components/santaremLogo.png`, `src/assets/components/Body.tsx`
- Impact: IDE/file-system case-sensitivity inconsistencies, confusion between code and static assets; the logo PNG lives beside source components.
- Fix approach: Move components to `src/components/` with PascalCase filenames (`Header.tsx`), move images to `src/assets/images/`.

**Empty directories and dead assets committed to workspace:**
- Issue: `src/backend/` exists but is completely empty; `public/icons.svg` is a leftover Vite template symbol sheet (Bluesky icon etc.) that is never referenced; `public/favicon.svg` appears to be the stock Vite logo rather than Santarém branding.
- Files: `src/backend/`, `public/icons.svg`, `public/favicon.svg`, `index.html` (line 5 references `/favicon.svg`)
- Impact: Misleading project structure ("backend" exists with no implementation), unused assets shipped in builds, incorrect branding.
- Fix approach: Remove `src/backend/` or populate it with the intended API; delete unused `icons.svg`; replace `favicon.svg` with project logo.

**TypeScript strictness disabled:**
- Issue: `tsconfig.app.json` and `tsconfig.node.json` omit `"strict": true` (and `strictNullChecks`, `noImplicitAny`). Only `noUnusedLocals`, `noUnusedParameters`, `erasableSyntaxOnly`, `noFallthroughCasesInSwitch` are enabled. ESLint uses non-type-aware `tseslint.configs.recommended` only.
- Files: `tsconfig.app.json`, `tsconfig.node.json`, `eslint.config.js`
- Impact: Null/undefined errors and implicit `any` can enter the codebase unchecked (e.g., `document.getElementById('root')!` would not be caught if the assertion were removed). Type-aware lint rules recommended by the template README are not enabled.
- Fix approach: Add `"strict": true` and `"noUncheckedIndexedAccess": true` to both configs; switch ESLint to `tseslint.configs.recommendedTypeChecked` with parserOptions project references.

**State and document mutations without persistence or cleanup:**
- Issue: Dark mode, high-contrast mode, and font size are local `useState` values in `Header`; each is applied by mutating `document.documentElement.dataset` / `.style` inside `useEffect` (lines 523–533). No `localStorage`, no `prefers-color-scheme`/`prefers-contrast` detection, no `prefers-reduced-motion` check for JS, and no cleanup on unmount. Theme state also is not lifted into the MUI `ThemeProvider` (only typography is themed in `src/main.tsx`).
- Files: `src/assets/components/header.tsx` (lines 517–533), `src/main.tsx` (lines 10–15)
- Impact: Preferences reset on every reload (including clicking the brand link `href="/"`), dark-mode users get a light flash (FOUC), system accessibility settings are ignored, and MUI components that read theme palette won't follow the CSS-variable dark theme.
- Fix approach: Create a `ThemeContext` / `usePreferences` hook persisted to `localStorage`, initialize from `localStorage`/`matchMedia` before first paint (inline script in `index.html` or root initialization), and configure `createTheme` palette + `CssBaseline` to align with the CSS variables in `src/index.css`.

**Default Vite README left in place:**
- Issue: `README.md` is the stock Vite React+TS template documentation; it documents Vite plugins and ESLint config expansion instead of this project ("Sua Santarém — Transparência Legislativa").
- Files: `README.md`
- Impact: No onboarding documentation for setup, architecture, or domain purpose.
- Fix approach: Replace with project-specific README covering purpose, scripts, structure, and contribution rules.

**No version control repository:**
- Issue: `git status` reports "not a git repository"; the project has no `.git/`. `dist/` exists only as local build output (ignored by `.gitignore`).
- Files: `.gitignore`, project root
- Impact: No history, blame, branching, or backup safety net for changes; cannot review diffs or roll back.
- Fix approach: Initialize git and make an initial commit before further work.

## Known Bugs

**All navigation anchors point to non-existent targets:**
- Symptoms: Clicking `Prefeitura`, `Câmara`, `Gastos`, `Transparência`, `Legislação`, `Sobre`, `Portal da Transparência`, `Dados Abertos`, `Câmara Municipal`, `Mapa do Site`, or `Acessibilidade` changes only the URL hash; the viewport does not scroll and no section is shown because no element in the DOM has those IDs.
- Files: `src/assets/components/header.tsx` (NAV_ITEMS lines 26–33; utility links lines 138–146, 223–229; nav rendering lines 478–493, 579–589), `src/App.tsx` (only renders `<Header />`)
- Trigger: Any click on a nav link or utility link.
- Workaround: None; anchors are inert.

**Search form is non-functional:**
- Symptoms: Submitting the search bar (press Enter or click "Pesquisar") does nothing. `handleSubmit` only calls `event.preventDefault()`; the `<InputBase>` is uncontrolled with no state, and the portal `<select>` value is never read.
- Files: `src/assets/components/header.tsx` (lines 339–342, 362–437)
- Trigger: Submit the form with any query.
- Workaround: None.

**Desktop nav "has menu" affordance is decorative:**
- Symptoms: `Prefeitura` and `Câmara` render an `ExpandMoreIcon` chevron suggesting dropdown menus, but clicking them is a plain anchor with no menu. Mobile drawer shows the same chevron with no expandable submenu.
- Files: `src/assets/components/header.tsx` (lines 27–28, 491, 584)
- Trigger: Click `Prefeitura`/`Câmara` in header or drawer.
- Workaround: None.

**Brand link triggers full page reload and wipes preferences:**
- Symptoms: The logo/brand is `<a href="/">` (raw anchor) rather than client-side navigation; clicking it reloads the app and resets dark-mode/contrast/font-size state.
- Files: `src/assets/components/header.tsx` (line 259–261)
- Trigger: Click the "Sua Santarém" logo.
- Workaround: None; persistence would fix state loss.

**High-contrast and dark themes are partially overridden by hardcoded colors:**
- Symptoms: In `html[data-contrast='high']`, the "Acessibilidade" pill keeps hardcoded `bgcolor: '#ffffff'` and `color: '#0b5597'` (lines 231–243), and the logo tile keeps `bgcolor: '#ffffff'` (line 277). The `<select>` options are forced to light colors (`color: '#12243a'`, `backgroundColor: '#ffffff'`, line 387), so high-contrast mode does not render these controls black/yellow as the tokens specify.
- Files: `src/assets/components/header.tsx` (lines 231–243, 277, 387), `src/index.css` (lines 31–51)
- Trigger: Enable "Alto Contraste" (or dark mode) and inspect the pill/logo/select dropdown.
- Workaround: None.

## Security Considerations

**No Secrets or Backend Surface Present:**
- Risk: None currently detected; the app is purely static client-side with no API calls, auth, forms, or environment variables. `.env` files are absent.
- Files: `package.json`, `src/`
- Current mitigation: No external data handling exists.
- Recommendations: When search/backend is implemented, avoid inserting user input into `dangerouslySetInnerHTML`, validate the portal filter server-side, and configure a strict Content Security Policy for the static host.

**Raw anchor `href="/"` and hash links:**
- Risk: Low. Hash-only links are safe; the brand uses a root-relative path. No open-redirect or injection vector currently.
- Files: `src/assets/components/header.tsx`
- Current mitigation: Values are static constants; `slugify` only processes compile-time `NAV_ITEMS`.
- Recommendations: If nav items become dynamic (CMS/API), sanitize/validate hrefs and avoid `javascript:` URLs.

**Third-party SVG/favicon leftovers:**
- Risk: Low supply-chain/branding risk; `public/icons.svg` contains icons from the Vite starter and unused `symbol` definitions. Static SVG can contain scripts only if inlined; it is referenced nowhere.
- Files: `public/icons.svg`, `public/favicon.svg`
- Current mitigation: Not referenced by app code.
- Recommendations: Delete unused assets to shrink deploy surface.

## Performance Bottlenecks

**Emotion sx re-created on every render:**
- Issue: Over 50 inline `sx={{ ... }}` object literals are defined inside `Header`, `UtilityBar`, `Brand`, `SearchBar`, and `MobileMenu`. Each toggle of dark mode, contrast, or menu state re-renders and forces Emotion to hash/serialize all style objects. Only `CONTAINER_SX`, `utilityButtonSx`, `topLinkSx`, and `navButtonSx` are hoisted module-level constants.
- Files: `src/assets/components/header.tsx` (e.g., lines 105–253, 259–335, 344–437, 452–513, 550–612)
- Cause: Style objects declared inline in JSX with `sx`; combined with top-level state (`dark`, `highContrast`, `fontStep`, `drawerOpen`) living in `Header`.
- Improvement path: Hoist static `sx` objects out of render (or extract to `headerStyles.ts`), split subcomponents and wrap with `React.memo`, or move constant styles to CSS classes/modules since CSS variables already drive theming.

**Monolithic re-render tree:**
- Issue: Toggling the dark-mode switch in the utility bar or mobile drawer re-renders the entire header (brand, search, nav, drawer) because all state lives in `Header`; MUI `Switch`/`Drawer` plus Emotion style recalculation magnify the cost.
- Files: `src/assets/components/header.tsx` (lines 517–548, 614–619)
- Cause: No memoization or context split; `onToggleDark` handlers are new closures each render.
- Improvement path: Move theme state to a context with `useCallback` handlers; memoize `Brand`, `SearchBar`, `UtilityBar`, and `MobileMenu`.

**MUI + Emotion bundle size:**
- Issue: MUI v9 with Emotion, `@mui/icons-material`, and per-component imports; the built output includes MUI runtime even though most styling is already CSS variables in `src/index.css`.
- Files: `package.json`, `src/assets/components/header.tsx` (imports lines 2–21), `dist/assets/`
- Cause: Using MUI components only for layout/Button/Switch/Drawer/InputBase while also maintaining a parallel hand-written CSS variable design system.
- Improvement path: Decide whether MUI is the design system; if CSS variables remain primary, evaluate custom lightweight components or `@mui/material` `CssVarsProvider` with theme tokens so styles aren't duplicated.

## Fragile Areas

**Header state ↔ CSS variable contract:**
- Files: `src/assets/components/header.tsx`, `src/index.css`
- Why fragile: Theme appearance depends on the exact `data-theme="dark"` and `data-contrast="high"` attributes plus `fontStep` inline `html.style.fontSize`. Any refactor that renames the attributes or moves them off `<html>` silently breaks theming. `src/main.tsx`'s MUI theme is independent and will not react.
- Safe modification: Keep attribute names and the CSS selectors in `src/index.css` in sync; add a test/Storybook check for each combination before changing.
- Test coverage: None.

**Accessibility scaling is only partially effective:**
- Files: `src/assets/components/header.tsx` (lines 531–533), `src/index.css`
- Why fragile: `fontStep` changes root `font-size` in percent, which scales `rem` values but not the many hardcoded `px` dimensions (e.g., `minHeight: 38`, `width: 310`, `px` paddings, logo box `width: { xs: 60, sm: 72, md: 84 }`). Users relying on A+/A− get inconsistent scaling; extreme values can cause wrapping/clipping in the utility bar (`whiteSpace: 'nowrap'` links, long labels).
- Safe modification: Convert fixed sizes to `rem` or clamp/scale layout dimensions; test at 200% zoom and with OS font scaling.
- Test coverage: None.

**Theme initialization race (FOUC):**
- Files: `src/assets/components/header.tsx` (lines 523–533), `index.html`
- Why fragile: If persisted/system dark mode is added, applying it in `useEffect` after first paint causes a flash of light theme and layout jump (font size). Currently state always starts light so no persistence path exists.
- Safe modification: Apply initial dataset before React mounts via a small inline script in `index.html` and read it back in `useState` initializer.
- Test coverage: None.

**Icon/asset import coupling:**
- Files: `src/assets/components/header.tsx` (line 22), `src/assets/components/santaremLogo.png`
- Why fragile: Component file imports a sibling PNG with relative path; moving either file breaks the build. The image has no dimensions metadata, and the white tile is hardcoded for a logo that may not be transparent/light-on-dark safe.
- Safe modification: Move images to `src/assets/images/` and import via alias; verify contrast on dark/high-contrast themes.
- Test coverage: None.

## Scaling Limits

**Single-page shell with no content sections or router:**
- Current capacity: Only a header renders (`src/App.tsx`). There is no router, no pages, no data layer.
- Limit: Adding real pages will require routing (e.g., React Router) and link targets; the current hash-only `slugify` scheme breaks as soon as nav labels contain duplicates or need sub-routes.
- Scaling path: Introduce a router or section registry mapping nav items to real routes/section IDs; replace hardcoded `href={'#' + slugify(label)}` with typed route objects.

**All navigation and portal metadata are static constants:**
- Current capacity: `NAV_ITEMS`, portal `<option>` values, and utility links are hardcoded in `header.tsx`.
- Limit: Lookup/data pages will need dynamic menu generation, permission visibility, and active-state highlighting (`aria-current`).
- Scaling path: Move nav config to a `config/navigation.ts` module or data source; derive active state from route.

## Dependencies at Risk

**Very-new major versions pinned with caret ranges:**
- Risk: `package.json` uses caret ranges for fast-moving majors: `react`/`react-dom` `^19.3.1`, `@mui/material`/`@mui/icons-material` `^9.6.0`, `typescript` `~6.0.3`, `vite` `^8.4.5`, `eslint` `^10.17.0`, `@types/node` `^26.6.12`, `@vitejs/plugin-react` `^6.3.1`. Caret allows minor/patch drift, which on brand-new majors can introduce breaking changes or peer conflicts; ecosystem docs/skills often lag these versions.
- Files: `package.json`, `package-lock.json`
- Impact: `npm install` may pull versions with different APIs; community examples for MUI/React often target older majors (e.g., MUI v5/v6/v7, React 18) and subtle differences (e.g., `slotProps` usage at lines 212, 409, 457, 504) can break on minor upgrades.
- Migration plan: Pin exact or tilde versions for critical deps; enable Dependabot/Renovate; keep `npm ci` and lockfile committed; verify `npm run build` and `npm run lint` after upgrades.

**No Node version constraint:**
- Risk: No `engines` field in `package.json`, no `.nvmrc`/`.node-version`; Vite 8/TS 6 may require a newer Node than contributors' defaults.
- Files: `package.json`
- Impact: Reproducibility issues and confusing install failures across machines.
- Migration plan: Add `.nvmrc` / `engines.node` documenting the supported Node version.

**No runtime dependency guard / stale build artifacts:**
- Risk: `dist/` exists locally with no repo history; build output could be deployed stale or committed accidentally if `.gitignore` is bypassed.
- Files: `dist/`, `.gitignore`
- Impact: Wrong version shipped.
- Migration plan: Build only in CI, never commit `dist/`; add a `typecheck` script.

## Missing Critical Features

**Main page content / body:**
- Problem: `src/App.tsx` renders only `<Header />`; `Body.tsx` is an empty file. The portal's substantive content (transparency dashboards, search results, legislation) does not exist.
- Blocks: Any user goal beyond looking at the header; all navigation anchors are dead ends.

**Working search and portal filter:**
- Problem: Search bar and portal select are UI-only; there is no search index, API client, or result rendering.
- Blocks: The core value proposition "O que você procura? Ex.: gastos, licitação ou vereador".

**Persistence of accessibility preferences:**
- Problem: Dark mode, high contrast, and font size reset on reload; no respect for system `prefers-color-scheme` / `prefers-contrast`.
- Blocks: Usable accessibility compliance across sessions.

**Routing / active navigation state:**
- Problem: No router, no active section highlighting (`aria-current`), no 404/empty states.
- Blocks: Multi-page navigation and SEO-addressable routes.

**Automated quality gates / CI:**
- Problem: No test runner, no CI workflow, no pre-commit hooks, no `typecheck` npm script (only `build` runs `tsc -b`).
- Blocks: Safe refactoring and regression prevention.

**Project documentation:**
- Problem: `README.md` is the Vite template; no CONTEXT/architecture/domain docs.
- Blocks: Onboarding and a shared understanding of "Sua Santarém" requirements.

## Test Coverage Gaps

**Entire application is untested:**
- What's not tested: All components and interactions — header rendering, utility toggles (dark/contrast/A–A+ bounds), drawer open/close, search form submit, nav link generation via `slugify`, theme attribute side effects.
- Files: `src/App.tsx`, `src/main.tsx`, `src/assets/components/header.tsx`, `src/index.css`
- Risk: Refactors of the 624-line header or theme contract can silently break layout, accessibility attributes, or toggle behavior.
- Priority: High

**Accessibility behavior untested:**
- What's not tested: Keyboard focus order, drawer focus trap/return, `aria-label`/`aria-pressed`/`aria-expanded` bindings, contrast theme rendering, reduced-motion path.
- Files: `src/assets/components/header.tsx`, `src/index.css`
- Risk: Regressions in the accessibility controls that the product explicitly advertises ("Acessibilidade", "Alto Contraste", A+/A−).
- Priority: High

**Build/tooling configuration untested:**
- What's not tested: No CI check that `npm run build` and `npm run lint` succeed; no smoke test that the produced `dist/index.html` loads.
- Files: `package.json`, `vite.config.ts`, `eslint.config.js`
- Risk: Dependency bumps (see Dependencies at Risk) break builds silently until deploy.
- Priority: Medium

---

*Concerns audit: 2026-12-23*
