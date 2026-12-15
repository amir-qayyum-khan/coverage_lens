# Build Guide — Code Coverage Lens

This guide explains how to package Code Coverage Lens into a standalone Windows executable.

## Prerequisites

1. Configure the apps catalog (optional for a generic demo build; required for dashboard features). See **Configuration paths** below.
2. Install dependencies: `npm install`
3. Build the renderer: `npm run build`

## Create portable EXE

```bash
npm run dist
```

Find the portable executable under `dist_electron/` (name includes the version from `package.json`).

## Configuration paths

At startup the main process looks for `apps.config.json` in this order (first readable file wins):

1. **Electron userData** — `app.getPath('userData')/apps.config.json` (good for per-user installs)
2. **Next to the executable** — same directory as `app.getPath('exe')`
3. **Packaged resources** — `process.resourcesPath/apps.config.json` and `app.asar.unpacked/apps.config.json`
4. **Development** — project root next to `main.js` (`__dirname/apps.config.json`)

Copy `apps.config.example.json` as a starting point. The file is gitignored at the repository root only (`/apps.config.json`).

## Build metadata

- `build.appId`: `com.amirqayyumkhan.codecoveragelens`
- `build.productName`: `Code Coverage Lens`