const path = require('path');

/**
 * Candidate paths for apps.config.json (first existing wins at load time).
 * @param {import('electron').App} electronApp
 * @param {string} mainDir - Directory containing main.js (dev / unpacked app)
 * @returns {string[]}
 */
function listAppsConfigCandidates(electronApp, mainDir) {
    const candidates = [];
    if (electronApp) {
        try {
            candidates.push(path.join(electronApp.getPath('userData'), 'apps.config.json'));
        } catch {
            // app not ready
        }
        try {
            candidates.push(path.join(path.dirname(electronApp.getPath('exe')), 'apps.config.json'));
        } catch {
            // ignore
        }
    }
    if (process.resourcesPath) {
        candidates.push(path.join(process.resourcesPath, 'apps.config.json'));
        candidates.push(path.join(process.resourcesPath, 'app.asar.unpacked', 'apps.config.json'));
    }
    if (mainDir) {
        candidates.push(path.join(mainDir, 'apps.config.json'));
    }
    return [...new Set(candidates)];
}

/**
 * Pick the first path that exists, or the highest-priority path for error messaging.
 * @param {string[]} candidates
 * @param {(p: string) => boolean} existsSync
 * @returns {{ configPath: string, found: boolean }}
 */
function resolveExistingAppsConfigPath(candidates, existsSync) {
    for (const p of candidates) {
        if (existsSync(p)) {
            return { configPath: p, found: true };
        }
    }
    return { configPath: candidates[0] || '', found: false };
}

module.exports = { listAppsConfigCandidates, resolveExistingAppsConfigPath };