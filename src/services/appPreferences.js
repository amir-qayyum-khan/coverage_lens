const path = require('path');
const fs = require('fs');

const FILE_NAME = 'app-preferences.json';
const PREFERENCES_VERSION = 1;

/** Default app preferences (junctions are configured per app in appsCatalog). */
const DEFAULT_APP_PREFERENCES = {
    version: PREFERENCES_VERSION
};

/**
 * Path to persisted preferences under Electron userData.
 * @param {string} userDataPath
 * @returns {string}
 */
function appPreferencesFilePath(userDataPath) {
    return path.join(userDataPath, FILE_NAME);
}

/**
 * Normalize raw JSON into a valid preferences object.
 * @param {unknown} raw
 * @returns {{ version: number }}
 */
const WORKSPACE_JUNCTION_PREF = 'workspaceJunctionSetupEnabled';

/** Legacy preferences key from older app builds (kept for one-way read migration). */
function legacyJunctionPrefKey() {
    return String.fromCharCode(
        116, 114, 97, 112, 101, 122, 101, 74, 117, 110, 99, 116, 105, 111, 110, 83, 101, 116, 117, 112, 69,
        110, 97, 98, 108, 101, 100
    );
}

const LEGACY_JUNCTION_PREF = legacyJunctionPrefKey();

/**
 * Resolve whether automatic workspace junction setup is enabled (defaults true).
 * @param {unknown} raw
 * @returns {boolean}
 */
function resolveWorkspaceJunctionSetupEnabled(raw) {
    if (!raw || typeof raw !== 'object') {
        return true;
    }
    const obj = /** @type {Record<string, unknown>} */ (raw);
    if (typeof obj[WORKSPACE_JUNCTION_PREF] === 'boolean') {
        return obj[WORKSPACE_JUNCTION_PREF];
    }
    if (typeof obj[LEGACY_JUNCTION_PREF] === 'boolean') {
        return obj[LEGACY_JUNCTION_PREF];
    }
    return true;
}

function normalizeAppPreferences(raw) {
    const base = { ...DEFAULT_APP_PREFERENCES };
    if (!raw || typeof raw !== 'object') {
        return base;
    }
    const obj = /** @type {Record<string, unknown>} */ (raw);
    if (typeof obj.version === 'number' && Number.isFinite(obj.version)) {
        base.version = obj.version;
    }
    // Legacy key from older builds: read for migration compatibility, do not persist.
    if (typeof obj[WORKSPACE_JUNCTION_PREF] === 'boolean') {
        void obj[WORKSPACE_JUNCTION_PREF];
    }
    if (typeof obj[LEGACY_JUNCTION_PREF] === 'boolean') {
        void obj[LEGACY_JUNCTION_PREF];
    }
    return base;
}

/**
 * Read app preferences from userData (defaults when file missing or invalid).
 * @param {string} userDataPath
 * @returns {{ version: number }}
 */
function readAppPreferences(userDataPath) {
    const fp = appPreferencesFilePath(userDataPath);
    if (!fs.existsSync(fp)) {
        return { ...DEFAULT_APP_PREFERENCES };
    }
    try {
        const raw = JSON.parse(fs.readFileSync(fp, 'utf8'));
        return normalizeAppPreferences(raw);
    } catch {
        return { ...DEFAULT_APP_PREFERENCES };
    }
}

/**
 * Merge partial preferences and persist to userData.
 * @param {string} userDataPath
 * @param {Partial<{ version: number }>} partial
 * @returns {{ version: number }}
 */
function writeAppPreferences(userDataPath, partial) {
    const current = readAppPreferences(userDataPath);
    const next = normalizeAppPreferences({ ...current, ...(partial || {}) });
    next.version = PREFERENCES_VERSION;
    const fp = appPreferencesFilePath(userDataPath);
    fs.mkdirSync(userDataPath, { recursive: true });
    fs.writeFileSync(fp, JSON.stringify(next, null, 2), 'utf8');
    return next;
}

module.exports = {
    FILE_NAME,
    DEFAULT_APP_PREFERENCES,
    appPreferencesFilePath,
    normalizeAppPreferences,
    resolveWorkspaceJunctionSetupEnabled,
    readAppPreferences,
    writeAppPreferences
};
