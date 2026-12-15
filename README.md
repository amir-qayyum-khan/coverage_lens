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

## Developer setup: `apps.config.json`

### Why this file exists

The **real app catalog** (display names, Git clone URLs, junction layout, and integration endpoints) is intentionally **not** in the public repository. Instead you maintain a local `apps.config.json` on your machine or next to a packaged build.

- The file is **gitignored** with a **root-only** rule: `/apps.config.json` (nested copies are not ignored).
- **Never commit** `apps.config.json` — it often contains private URLs and org-specific names.

The main process reads the file at startup and exposes a sanitized snapshot to the renderer over IPC (`apps:getCatalog`). Without a valid catalog, the app still launches; **Dashboard** and **Super Dashboard** show an **empty catalog** and a short hint to create `apps.config.json`.

### Quick start

```bash
cp apps.config.example.json apps.config.json
# Edit apps.config.json with your Git hosts, app names, and branches.
```

Use placeholder hosts such as `https://git.example.com/...` only in examples you share publicly. Point `url` values at repositories you can clone with your own credentials.

### Where the app looks for the file

On `app.whenReady()`, the main process builds a candidate list via `listAppsConfigCandidates()` in `src/data/appsConfigPaths.js` and loads the **first path that exists** (`loadAppsConfigFromCandidates` in `src/data/appsConfigLoader.js`):

| Priority | Location | Typical use |
|---------:|----------|-------------|
| 1 | `{userData}/apps.config.json` | Per-user config (recommended for installed builds) |
| 2 | `{dirname(exe)}/apps.config.json` | Portable / install folder |
| 3 | `{resourcesPath}/apps.config.json` | Packaged app resources |
| 4 | `{resourcesPath}/app.asar.unpacked/apps.config.json` | Unpacked resources beside `app.asar` |
| 5 | `{mainDir}/apps.config.json` | **Development** — project root (directory containing `main.js`) |

`userData` comes from Electron `app.getPath('userData')` for this app (`package.json` → `build.productName` **Code Coverage Lens**, `build.appId` `com.amirqayyumkhan.codecoveragelens`):

| OS | `userData` directory (append `apps.config.json`) |
|----|--------------------------------------------------|
| **Linux** | `~/.config/Code Coverage Lens/` (or `$XDG_CONFIG_HOME/Code Coverage Lens/` when set) |
| **macOS** | `~/Library/Application Support/Code Coverage Lens/` |
| **Windows** | `%APPDATA%\Code Coverage Lens\` |

If no candidate file exists, the loader still records the highest-priority path for error messaging and leaves the in-app catalog empty.

**Tests only:** `APPS_CONFIG_PATH` overrides the default path when set (see `resolveAppsConfigPath` in `appsConfigLoader.js`). Unit tests point at `test/fixtures/apps.fixture.json` — not your local `apps.config.json`.

### Catalog layout (primary vs secondary)

`catalogGroups` is an ordered array:

- **Index `0`** — **Primary** apps (Dashboard first column; assistant “primary” group).
- **Index `1`** — **Secondary** / library apps (Dashboard second column; assistant “secondary” group).

Additional groups are ignored by current UI code. Each group has a stable `id`, human `label`, and `apps[]`.

### Configuration reference

All keys below are read by `normalizeAppsConfig()` in `src/data/appsConfigLoader.js`. Invalid entries are skipped (for example, an app without both `name` and `url`). Omitted sections fall back to the defaults in the table.

#### Top-level keys

| Key | Type | Required | Default | Purpose |
|-----|------|----------|---------|---------|
| `catalogGroups` | `array` | No | `[]` | Ordered dashboard / assistant app groups (see [Catalog layout](#catalog-layout-primary-vs-secondary)). |
| `junction` | `object` | No | See `junction.*` defaults | Windows workspace junction (symlink) setup when cloning UI repos. |
| `integrations` | `object` | No | See `integrations.*` defaults | Git host links and committer identity for automated coverage commits. |
| `assistant` | `object` | No | See `assistant.*` defaults | Administrator contact string in the AI assistant tab. |
| `defaults` | `object` | No | See `defaults.*` defaults | Branch fallbacks when per-app or remote branches are missing. |

#### `catalogGroups[]` (group object)

| Key | Type | Required | Default | Purpose |
|-----|------|----------|---------|---------|
| `id` | `string` | No | `"group"` | Stable group id (first group is often `"primary"`, second `"secondary"`). |
| `label` | `string` | No | value of `id` | Column heading in Dashboard / Super Dashboard. |
| `apps` | `array` | No | `[]` | Apps in this group. |

#### `catalogGroups[].apps[]` (app object)

| Key | Type | Required | Default | Purpose |
|-----|------|----------|---------|---------|
| `name` | `string` | **Yes** | — | Display name in UI, assistant entity map, and test-run labels. |
| `url` | `string` | **Yes** | — | Git remote URL used for clone / dashboard flows. |
| `defaultBranch` | `string` | No | `defaults.defaultBranchFallback` | Default branch in Dashboard branch inputs and assistant `run_unit_tests`. |
| `junctions` | `string[]` | No | none | Junction **link names** to create under this app’s clone (must match `junction.specs[].linkName`). |
| `sourceRoot` | `string` | No | auto-detect | Relative path to application source inside the clone (e.g. `source/UI/src`, `components`). Used for analysis paths and Jest scoping. |
| `scopeJestToSourceRoot` | `boolean` | No | `false` | When `true`, Jest coverage is scoped to `sourceRoot` for this app. |

#### `junction`

| Key | Type | Required | Default | Purpose |
|-----|------|----------|---------|---------|
| `standardLinkNames` | `string[]` | No | `[]` | Link names for the standard junction profile (e.g. shared libraries). |
| `coreLinkNames` | `string[]` | No | `[]` | Link names for the core profile (includes extra links such as `lib-track`). |
| `specs` | `array` | No | `[]` | Maps each `linkName` to a sibling `repoName` and `targetSubPath` inside that sibling clone. |
| `specs[].linkName` | `string` | **Yes** (per spec) | — | Junction folder name created under the UI clone. |
| `specs[].repoName` | `string` | **Yes** (per spec) | — | Sibling repository folder name used when deriving clone URLs. |
| `specs[].targetSubPath` | `string[]` | No | `[]` | Path segments under the sibling clone pointing at link target source. |
| `gitSshFallbackBase` | `string` | No | `""` | SSH base when sibling URL cannot be derived from `origin` (e.g. `git@git.example.com:org`). |
| `primaryWorkspaceRepoFolder` | `string` | No | `""` | Primary workspace folder name for URL substitution in `deriveSiblingRepoUrl`. |
| `siblingBranchByRepo` | `object` | No | `{}` | Map of `repoName` → branch checked out for sibling clones. |
| `siblingBranchFallbacks` | `string[]` | No | `["main", "develop"]` | Branch names tried when resolving sibling clones. |
| `junctionSourceRepoFolders` | `string[]` | No | `[]` | Folder names treated as junction source repos when scanning parent directories. |
| `workspaceRepoFolderPattern` | `string` | No | `""` | Lowercased substring match on clone folder basename to infer core junction profile. |

#### `integrations`

| Key | Type | Required | Default | Purpose |
|-----|------|----------|---------|---------|
| `gitHostSettingsUrl` | `string` | No | `""` | Link opened for Git personal access token / app settings (Super Dashboard). |
| `gitReporterName` | `string` | No | `"Code Coverage Lens Reporter"` | Git author name for coverage report commits. |
| `gitReporterEmail` | `string` | No | `"coverage-lens@example.com"` | Git author email for coverage report commits. |

#### `assistant`

| Key | Type | Required | Default | Purpose |
|-----|------|----------|---------|---------|
| `adminEmail` | `string` | No | `""` | Shown when the assistant suggests contacting an administrator (renderer receives this via IPC). |

#### `defaults`

| Key | Type | Required | Default | Purpose |
|-----|------|----------|---------|---------|
| `defaultBranchFallback` | `string` | No | `"main"` | Branch used when an app omits `defaultBranch`. |
| `remoteCoverageBranchFallbacks` | `string[]` | No | `["main", "develop"]` | Extra branches tried when loading remote Super Dashboard metrics (after each app’s `defaultBranch`). |

When at least one app is loaded successfully, `catalogWarning` is cleared; otherwise the UI shows the empty-catalog message from the loader.

### Full example (annotated)

The committed template **`apps.config.example.json`** is the canonical minimal example. Below is the same structure with notes; copy the file, not this block, for a valid JSON starting point.

```jsonc
{
  // === catalogGroups[0] → primary Dashboard column ===
  "catalogGroups": [
    {
      "id": "primary",
      "label": "Primary applications",
      "apps": [
        {
          "name": "ExampleLaunchpadUI",
          "url": "https://git.example.com/org/example-launchpad-ui.git",
          "defaultBranch": "main"
        },
        {
          "name": "ExampleBookUI",
          "url": "https://git.example.com/org/example-book-ui.git",
          "junctions": ["lib-common", "lib-framework"],
          "defaultBranch": "main"
        },
        {
          "name": "ExampleTravelUI",
          "url": "https://git.example.com/org/example-travel-ui.git",
          "sourceRoot": "components",
          "scopeJestToSourceRoot": true,
          "defaultBranch": "develop"
        }
      ]
    },
    // === catalogGroups[1] → secondary / libraries column ===
    {
      "id": "secondary",
      "label": "Platform libraries",
      "apps": [
        {
          "name": "ExampleCoreUI",
          "url": "https://git.example.com/org/example-core-ui.git",
          "junctions": ["lib-common", "lib-framework", "lib-track"],
          "defaultBranch": "main"
        },
        {
          "name": "ExampleCommonUI",
          "url": "https://git.example.com/org/example-common-ui.git",
          "defaultBranch": "main"
        },
        {
          "name": "ExampleFrameworkUI",
          "url": "https://git.example.com/org/example-framework-ui.git",
          "defaultBranch": "develop"
        },
        {
          "name": "ExampleDriverUI",
          "url": "https://git.example.com/org/example-driver-ui.git",
          "junctions": ["lib-common", "lib-framework"],
          "sourceRoot": "source/UI/src",
          "defaultBranch": "main"
        }
      ]
    }
  ],
  "junction": {
    "standardLinkNames": ["lib-common", "lib-framework"],
    "coreLinkNames": ["lib-common", "lib-framework", "lib-track"],
    "specs": [
      {
        "linkName": "lib-common",
        "repoName": "ExampleCommonUI",
        "targetSubPath": ["source", "src"]
      },
      {
        "linkName": "lib-framework",
        "repoName": "ExampleFrameworkUI",
        "targetSubPath": ["source", "src"]
      },
      {
        "linkName": "lib-track",
        "repoName": "ExampleTrackUI",
        "targetSubPath": ["src"]
      }
    ],
    "gitSshFallbackBase": "git@git.example.com:org",
    "primaryWorkspaceRepoFolder": "ExampleCoreUI",
    "siblingBranchByRepo": {
      "ExampleFrameworkUI": "develop",
      "ExampleTrackUI": "develop-we"
    },
    "siblingBranchFallbacks": ["main", "develop-we", "develop"],
    "junctionSourceRepoFolders": ["ExampleCommonUI", "ExampleFrameworkUI", "ExampleTrackUI"],
    "workspaceRepoFolderPattern": "examplecoreui"
  },
  "integrations": {
    "gitHostSettingsUrl": "https://git.example.com/user/settings/applications",
    "gitReporterName": "Code Coverage Lens Reporter",
    "gitReporterEmail": "coverage-lens@example.com"
  },
  "assistant": {
    "adminEmail": "admin@example.com"
  },
  "defaults": {
    "defaultBranchFallback": "main",
    "remoteCoverageBranchFallbacks": ["main", "develop"]
  }
}
```

Packaged builds and more deployment notes: **`BUILD_GUIDE.md`**.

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