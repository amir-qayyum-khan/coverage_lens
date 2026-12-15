# Build Guide — Code Coverage Lens

This guide explains how to package Code Coverage Lens into a standalone Windows executable.

## Prerequisites

1. Copy `apps.config.example.json` to `apps.config.json` and configure your catalog (optional for a generic demo build; required for dashboard features).
2. Install dependencies: `npm install`
3. Build the renderer: `npm run build`

## Create portable EXE

```bash
npm run dist
```

Find the portable executable under `dist_electron/` (name includes the version from `package.json`).

## Configuration notes

- `build.appId`: `com.amirqayyumkhan.codecoveragelens`
- `build.productName`: `Code Coverage Lens`
- For production use alongside clones, place `apps.config.json` next to the executable or document your deployment path (main process reads `apps.config.json` from the application directory in development; packaged deployments should copy the file alongside the app per your release process).