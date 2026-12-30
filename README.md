# Kids Paint 🎨

An interactive, responsive, and kid-friendly web drawing and coloring application built with **TypeScript**, **React 19**, and **Vite**.

🌐 **Live Demo:** [https://ykrivopalov.github.io/kids-paint/](https://ykrivopalov.github.io/kids-paint/)

---

## ✨ Features

- **🖌️ Drawing Tools:**
  - **Brush (Кисть)**: Smooth, continuous freehand drawing.
  - **Fill / Paint Bucket (Заливка)**: Instant flood fill for enclosed areas. Works seamlessly on freehand brush drawings as well as coloring template outlines, with full color and Rainbow mode support.
  - **Spray (Распылитель)**: Realistic airbrush / spray particle effect.
  - **Eraser (Ластик)**: Easy touch-up eraser tool.
- **⭐ Stamps (Штампики):**
  - **Star (Звезда)**, **Heart (Сердце)**, **Flower (Цветок)**, **Circle (Круг)**, and **Sparkles (Блёстки)** stamps with one-click or continuous drag-stamping anywhere on the canvas.
  - Full color customization (palette + Rainbow mode).
  - Scalable with brush size controls.
- **😀 Emoji Picker (Эмодзи):**
  - Select the emoji stamp from the **Штампы** section to reveal a scrollable emoji panel just above the coloring templates.
  - 80+ emojis organized across categories — scroll left/right to browse and tap to select.
  - Tap or drag on the canvas to place the selected emoji.
  - Scalable with brush size controls.
- **🌈 Rich Palette & Rainbow Mode:**
  - 24+ vibrant preset colors.
  - Dynamic **Rainbow mode** that continuously shifts hue as you draw, stamp, or fill.
- **📏 Adjustable Brush & Stamp Sizes:**
  - Three convenient size presets (Small, Medium, Large).
- **🖼️ Coloring Templates (Раскраски):**
  - Overlay outlines including Star, Heart, Flower, Car, Cat, House, Rocket, Tree, and Sun.
  - Blank canvas mode for free drawing.
- **🛡️ Accidental Clear Protection:**
  - Confirmation modal before clearing the drawing to prevent accidental loss of art.
- **📱 Touch, Pointer & PWA Support:**
  - Works seamlessly across desktop mice, touch screens, and styluses via HTML5 Pointer Events (`touch-action: none`).
  - Installable as a standalone web app via `public/manifest.webmanifest` and `public/icon.svg`.

---

## 🛠️ Tech Stack & Architecture

- **Language:** [TypeScript](https://www.typescriptlang.org/) (`strict: true`, `erasableSyntaxOnly: true`)
- **Framework:** [React 19](https://react.dev/)
- **Bundler & Dev Server:** [Vite 5](https://vite.dev/)
- **Testing:** [Vitest](https://vitest.dev/) + `jsdom` + [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/)
- **Canvas Rendering:** HTML5 2D Canvas API
- **CI / Deployment:** GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml), using reusable workflows from [`ykrivopalov/web-kit`](https://github.com/ykrivopalov/web-kit)) publishing automatically to GitHub Pages (manual `npm run deploy` via [`gh-pages`](https://www.npmjs.com/package/gh-pages) is also supported)

### Project Structure

```
kids-paint/
├── .githooks/
│   └── pre-push             # Pre-push hook running npm run check
├── .github/
│   └── workflows/
│       └── ci.yml           # CI & automated GitHub Pages deploy via web-kit
├── public/
│   ├── icon.svg             # App favicon & PWA icon
│   └── manifest.webmanifest # Standalone PWA manifest
├── src/
│   ├── assets/
│   │   └── templates/       # SVG vector coloring outlines (car, cat, star, etc.)
│   ├── components/
│   │   ├── Canvas.tsx       # Core HTML5 Canvas drawing logic & pointer handlers
│   │   ├── EmojiPicker.tsx  # Scrollable emoji selection panel
│   │   ├── Modal.tsx        # Clear confirmation modal
│   │   ├── TemplateSelector.tsx # Template picker panel
│   │   └── Toolbar.tsx      # Tools, colors, size selection, and action buttons
│   ├── utils/
│   │   └── floodFill.ts     # Non-recursive 4-way flood fill algorithm & color utilities
│   ├── App.tsx              # Main app state and layout coordination
│   ├── App.css              # Layout & UI component styling
│   ├── index.css            # Base stylesheet
│   ├── main.tsx             # React entry point
│   └── types.ts             # Shared domain TypeScript types
├── tests/
│   ├── helpers/
│   │   └── mockCanvas.ts    # Typed 2D Canvas mock helper for component tests
│   ├── App.test.tsx         # App and UI controls integration tests
│   ├── Canvas.test.tsx      # Canvas drawing tools, stamps, fill, and ref API tests
│   ├── floodFill.test.ts    # Unit tests for flood fill algorithm and edge cases
│   └── setup.ts             # Vitest setup (RTL cleanup, PointerEvent polyfill)
├── eslint.config.js         # ESLint 9 flat config with typescript-eslint
├── tsconfig.base.json       # Shared strict TypeScript compiler options
├── tsconfig.json            # App/DOM TypeScript config
├── tsconfig.tests.json      # Tests TypeScript config
├── tsconfig.node.json       # Vite config TypeScript config
├── vite.config.ts           # Vite & Vitest configuration with base path for GitHub Pages
├── AGENTS.md                # Agent instructions (project specifics)
├── package.json
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v22.18.0 or higher recommended)
- [npm](https://www.npmjs.com/)

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/ykrivopalov/kids-paint.git
   cd kids-paint
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

### Running Locally

Start the Vite development server:

```bash
npm run dev
```

Open your browser and navigate to:
```
http://localhost:5173/kids-paint/
```

### Running Checks & Tests

Run the full verification pipeline (ESLint, TypeScript typecheck, Vitest tests with coverage, and production build):

```bash
npm run check
```

Individual commands:

```bash
npm run lint           # Run ESLint
npm run typecheck      # Run tsc across app, tests, and Vite config
npm test               # Run tests (vitest run)
npm run test:coverage  # Run tests with V8 coverage report
```

A pre-push git hook (`.githooks/pre-push`) is configured automatically on `npm install` and runs `npm run check`.

### Production Build

Build the project for production:

```bash
npm run build
```

Preview the production build locally:

```bash
npm run preview
```

### Deployment

Every push to `main` runs CI and automatically deploys `dist/` to GitHub Pages via [`.github/workflows/ci.yml`](.github/workflows/ci.yml).

Manual deployment is also available:

```bash
npm run deploy
```

---

## 📄 License

This project is licensed under the terms included in the [LICENSE](LICENSE) file.
