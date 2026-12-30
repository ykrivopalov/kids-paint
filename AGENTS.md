# AGENTS.md

Project-specific instructions for `kids-paint`. Shared engineering, testing, git-hook, and deploy rules live in [`ykrivopalov/web-kit`](https://github.com/ykrivopalov/web-kit) (`.agents/skills/ts-webapp-workflow`, `webapp-preview-and-deploy`, `ts-webapp-bootstrap`).

## Source of Truth

- [`README.md`](./README.md) is the single source of truth for features, architecture, structure, and setup. Consult it before changes and update it whenever features, scripts, dependencies, or workflows change.

## Verification

- `npm run check` — ESLint, `node --test --experimental-test-coverage`, and Vite production build.

## Project Specifics

- Stack: JavaScript/JSX + React 19 + Vite 5 (`base: '/kids-paint/'`). Do not migrate to TypeScript unless requested.
- Keep pure canvas/color algorithms (like [`src/utils/floodFill.js`](./src/utils/floodFill.js)) decoupled from React components and covered by `node --test` unit tests in `tests/`.
- PWA assets live in `public/icon.svg` and `public/manifest.webmanifest` (referenced via relative `./` paths in `index.html`).
- Pushes to `main` run CI and deploy automatically to GitHub Pages via `.github/workflows/ci.yml`.
