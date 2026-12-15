# Code Coverage Lens

Desktop app (Electron + React) for JavaScript code metrics, Jest test execution, coverage reporting, and Excel export. Built as a portfolio-friendly codebase: repository catalogs and internal Git URLs live in a local config file that is not committed.

![Electron](https://img.shields.io/badge/Electron-25.0.0-47848F?logo=electron)
![React](https://img.shields.io/badge/React-16.13.1-61DAFB?logo=react)
![Jest](https://img.shields.io/badge/Jest-27.5.1-C21325?logo=jest)

## Features

- **Code analysis** — LOC and statement counts via Acorn AST parsing
- **Jest coverage** — Run tests with coverage from the UI or dashboard flows
- **Folder & repo workflows** — Analyze arbitrary folders; clone/test from a configurable app catalog
- **Super Dashboard** — Parallel remote coverage fetch using Git credentials
- **Excel export** — Export merged results from the File menu
- **Optional AI assistant tab** — Local assistant integration when configured

## Screenshots

_Screenshots can be added here (main Report view, Dashboard, Super Dashboard)._

## Tech stack

- **Electron** — Desktop shell and IPC
- **React 16** — UI
- **Webpack** — Renderer bundle
- **Jest** — Unit tests for this project
- **xlsx** — Excel export

## Prerequisites

- Node.js 16+
- npm
- Git (for dashboard clone/test flows)

## Installation

```bash
git clone <your-fork-url>
cd code-coverage-lens
npm install
```

## Apps catalog configuration (required for Dashboard / Super Dashboard)

Internal repository URLs are **not** shipped in git. Copy the example file and edit it locally:

```bash
cp apps.config.example.json apps.config.json
```

`apps.config.json` is gitignored at the **repository root** only (`/apps.config.json`). At runtime the main process searches userData, the executable directory, packaged resources, then the project root (development). See `BUILD_GUIDE.md`.

### `apps.config.json` format

- **`catalogGroups`** — Array of `{ id, label, apps[] }`. Each app: `{ name, url, defaultBranch?, junctions?, sourceRoot?, scopeJestToSourceRoot? }`.
- **`junction`** — Windows junction setup: link names, sibling repo specs, SSH fallback base, branch rules.
- **`integrations`** — `gitHostSettingsUrl`, optional `gitReporterName` / `gitReporterEmail` for automated git commits.
- **`assistant`** — `adminEmail` shown when the assistant refers users to an administrator.
- **`defaults`** — `defaultBranchFallback`, `remoteCoverageBranchFallbacks`.

If the file is missing or invalid, the app still runs; Dashboard and Super Dashboard show an empty catalog and a short message explaining how to create `apps.config.json`.

See `apps.config.example.json` for a fully commented structure with placeholder URLs (`https://git.example.com/org/...`).

## Development

```bash
npm run dev
# or
npm run build && npm start
```

## Tests (this repository)

```bash
npm run test:jest
```

Jest loads `test/fixtures/apps.fixture.json` automatically (via `src/setupTests.js` / `src/jestCatalogSetup.js`).

## Package / portable build

```bash
npm run dist
```

Output: `dist_electron/` (portable Windows executable).

**App identity:** `package.json` → `build.appId` is `com.amirqayyumkhan.codecoveragelens` and `productName` is **Code Coverage Lens**. Existing installs under the old app id will appear as a separate application after you install this build.

## Project layout

```
├── main.js                 # Electron main process
├── preload.js              # IPC bridge
├── apps.config.example.json
├── apps.config.json        # local only (gitignored)
├── src/
│   ├── App.js
│   ├── components/
│   ├── data/               # Catalog loader + helpers
│   ├── services/
│   └── utils/
└── test/fixtures/          # Sample config for unit tests
```

## License

ISC