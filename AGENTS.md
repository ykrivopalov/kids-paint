# AGENTS.md

Project-specific instructions for `kids-paint`. Shared engineering, testing, git-hook, and deploy rules live in [`ykrivopalov/web-kit`](https://github.com/ykrivopalov/web-kit) (`.agents/skills/ts-webapp-workflow`, `webapp-preview-and-deploy`, `ts-webapp-bootstrap`).

## Source of Truth

- [`README.md`](./README.md) is the single source of truth for features, architecture, structure, and setup. Consult it before changes and update it whenever features, scripts, dependencies, or workflows change.

## Verification

- `npm run check` — ESLint, TypeScript typecheck (`tsc`), Vitest tests with coverage, and Vite production build.

## Project Specifics

- Stack: TypeScript/TSX (`strict: true`, `erasableSyntaxOnly: true`) + React 19 + Vite 5 (`base: '/kids-paint/'`).
- Shared domain types live in [`src/types.ts`](./src/types.ts). Keep pure canvas/color algorithms (like [`src/utils/floodFill.ts`](./src/utils/floodFill.ts)) decoupled from React components and covered by unit tests in `tests/`.
- Tests run with Vitest + `jsdom` + `@testing-library/react` (`tests/*.test.{ts,tsx}`), using typed canvas mocks from [`tests/helpers/mockCanvas.ts`](./tests/helpers/mockCanvas.ts).
- PWA assets live in `public/icon.svg` and `public/manifest.webmanifest` (referenced via relative `./` paths in `index.html`).
- Pushes to `main` run CI and deploy automatically to GitHub Pages via `.github/workflows/ci.yml`.
