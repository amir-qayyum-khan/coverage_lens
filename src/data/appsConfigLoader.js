const path = require('path');

/**
 * Lazy Node fs (main process / tests only). No top-level require so webpack renderer never pulls fs.
 * @returns {typeof import('fs')|null}
 */
function getFs() {
    try {
        // eslint-disable-next-line global-require
        return require('fs');
    } catch {
        return null;
    }
}

/** @typedef {{ name: string, url: string, defaultBranch?: string, junctions?: string[], sourceRoot?: string, scopeJestToSourceRoot?: boolean }} CatalogApp */
/** @typedef {{ id: string, label: string, apps: CatalogApp[] }} CatalogGroup */

const EMPTY_CONFIG = {
    loaded: false,
    configPath: null,
    error: null,
    catalogWarning:
        'Apps catalog is empty. Copy apps.config.example.json to apps.config.json in the project root and add your repositories.',
    catalogGroups: [],
    junction: {
        standardLinkNames: [],
        coreLinkNames: [],
        specs: [],
        gitSshFallbackBase: '',
        primaryWorkspaceRepoFolder: '',
        siblingBranchByRepo: {},
        siblingBranchFallbacks: ['main', 'develop'],
        junctionSourceRepoFolders: [],
        workspaceRepoFolderPattern: ''
    },
    integrations: {
        gitHostSettingsUrl: '',
        gitReporterName: 'Code Coverage Lens Reporter',
        gitReporterEmail: 'coverage-lens@example.com'
    },
    assistant: {
        adminEmail: ''
    },
    defaults: {
        defaultBranchFallback: 'main',
        remoteCoverageBranchFallbacks: ['main', 'develop']
    }
};

let state = { ...EMPTY_CONFIG, loaded: false };

/**
 * Resolve apps.config.json path (project root by default).
 * @param {string} [explicitPath]
 * @returns {string}
 */
function resolveAppsConfigPath(explicitPath) {
    if (explicitPath && typeof explicitPath === 'string') {
        return explicitPath;
    }
    if (process.env.APPS_CONFIG_PATH && String(process.env.APPS_CONFIG_PATH).trim()) {
        return path.resolve(process.env.APPS_CONFIG_PATH);
    }
    return path.resolve(__dirname, '..', '..', 'apps.config.json');
}

/**
 * Normalize raw JSON into a validated in-memory config.
 * @param {unknown} raw
 * @returns {typeof EMPTY_CONFIG}
 */
function normalizeAppsConfig(raw) {
    const base = JSON.parse(JSON.stringify(EMPTY_CONFIG));
    if (!raw || typeof raw !== 'object') {
        return base;
    }

    const obj = /** @type {Record<string, unknown>} */ (raw);

    if (Array.isArray(obj.catalogGroups)) {
        for (const group of obj.catalogGroups) {
            if (!group || typeof group !== 'object') continue;
            const g = /** @type {Record<string, unknown>} */ (group);
            const id = typeof g.id === 'string' && g.id.trim() ? g.id.trim() : 'group';
            const label = typeof g.label === 'string' && g.label.trim() ? g.label.trim() : id;
            const apps = [];
            if (Array.isArray(g.apps)) {
                for (const app of g.apps) {
                    if (!app || typeof app !== 'object') continue;
                    const a = /** @type {Record<string, unknown>} */ (app);
                    if (typeof a.name !== 'string' || !a.name.trim()) continue;
                    if (typeof a.url !== 'string' || !a.url.trim()) continue;
                    /** @type {CatalogApp} */
                    const entry = {
                        name: a.name.trim(),
                        url: a.url.trim()
                    };
                    if (typeof a.defaultBranch === 'string' && a.defaultBranch.trim()) {
                        entry.defaultBranch = a.defaultBranch.trim();
                    }
                    if (Array.isArray(a.junctions)) {
                        entry.junctions = a.junctions.filter((j) => typeof j === 'string');
                    }
                    if (typeof a.sourceRoot === 'string') {
                        entry.sourceRoot = a.sourceRoot;
                    }
                    if (a.scopeJestToSourceRoot === true) {
                        entry.scopeJestToSourceRoot = true;
                    }
                    apps.push(entry);
                }
            }
            base.catalogGroups.push({ id, label, apps });
        }
    }

    if (obj.junction && typeof obj.junction === 'object') {
        const j = /** @type {Record<string, unknown>} */ (obj.junction);
        const pickStrings = (key) =>
            Array.isArray(j[key]) ? j[key].filter((x) => typeof x === 'string') : base.junction[key];
        base.junction.standardLinkNames = pickStrings('standardLinkNames');
        base.junction.coreLinkNames = pickStrings('coreLinkNames');
        if (typeof j.gitSshFallbackBase === 'string') {
            base.junction.gitSshFallbackBase = j.gitSshFallbackBase.trim();
        }
        if (typeof j.primaryWorkspaceRepoFolder === 'string') {
            base.junction.primaryWorkspaceRepoFolder = j.primaryWorkspaceRepoFolder.trim();
        }
        if (typeof j.workspaceRepoFolderPattern === 'string') {
            base.junction.workspaceRepoFolderPattern = j.workspaceRepoFolderPattern.trim().toLowerCase();
        }
        if (Array.isArray(j.junctionSourceRepoFolders)) {
            base.junction.junctionSourceRepoFolders = j.junctionSourceRepoFolders.filter(
                (x) => typeof x === 'string'
            );
        }
        if (j.siblingBranchByRepo && typeof j.siblingBranchByRepo === 'object') {
            base.junction.siblingBranchByRepo = { .../** @type {object} */ (j.siblingBranchByRepo) };
        }
        if (Array.isArray(j.siblingBranchFallbacks)) {
            base.junction.siblingBranchFallbacks = j.siblingBranchFallbacks.filter((x) => typeof x === 'string');
        }
        if (Array.isArray(j.specs)) {
            for (const spec of j.specs) {
                if (!spec || typeof spec !== 'object') continue;
                const s = /** @type {Record<string, unknown>} */ (spec);
                if (typeof s.linkName !== 'string' || typeof s.repoName !== 'string') continue;
                const targetSubPath = Array.isArray(s.targetSubPath)
                    ? s.targetSubPath.filter((p) => typeof p === 'string')
                    : [];
                base.junction.specs.push({
                    linkName: s.linkName,
                    repoName: s.repoName,
                    targetSubPath
                });
            }
        }
    }

    if (obj.integrations && typeof obj.integrations === 'object') {
        const i = /** @type {Record<string, unknown>} */ (obj.integrations);
        if (typeof i.gitHostSettingsUrl === 'string') {
            base.integrations.gitHostSettingsUrl = i.gitHostSettingsUrl.trim();
        }
        if (typeof i.gitReporterName === 'string' && i.gitReporterName.trim()) {
            base.integrations.gitReporterName = i.gitReporterName.trim();
        }
        if (typeof i.gitReporterEmail === 'string' && i.gitReporterEmail.trim()) {
            base.integrations.gitReporterEmail = i.gitReporterEmail.trim();
        }
    }

    if (obj.assistant && typeof obj.assistant === 'object') {
        const a = /** @type {Record<string, unknown>} */ (obj.assistant);
        if (typeof a.adminEmail === 'string') {
            base.assistant.adminEmail = a.adminEmail.trim();
        }
    }

    if (obj.defaults && typeof obj.defaults === 'object') {
        const d = /** @type {Record<string, unknown>} */ (obj.defaults);
        if (typeof d.defaultBranchFallback === 'string' && d.defaultBranchFallback.trim()) {
            base.defaults.defaultBranchFallback = d.defaultBranchFallback.trim();
        }
        if (Array.isArray(d.remoteCoverageBranchFallbacks)) {
            base.defaults.remoteCoverageBranchFallbacks = d.remoteCoverageBranchFallbacks.filter(
                (x) => typeof x === 'string'
            );
        }
    }

    if (base.catalogGroups.some((g) => g.apps.length > 0)) {
        base.catalogWarning = null;
    }

    return base;
}

/**
 * Load apps.config.json from disk into the module singleton.
 * @param {string} [configPath]
 * @returns {{ loaded: boolean, error: string|null, configPath: string }}
 */
function loadAppsConfigFromDisk(configPath) {
    const fs = getFs();
    const resolved = resolveAppsConfigPath(configPath);
    try {
        if (!fs || !fs.existsSync(resolved)) {
            state = {
                ...EMPTY_CONFIG,
                loaded: true,
                configPath: resolved,
                error: `Config file not found: ${resolved}`
            };
            return { loaded: true, error: state.error, configPath: resolved };
        }
        const text = fs.readFileSync(resolved, 'utf8'); // fs verified above
        const parsed = JSON.parse(text);
        const normalized = normalizeAppsConfig(parsed);
        state = {
            ...normalized,
            loaded: true,
            configPath: resolved,
            error: null
        };
        return { loaded: true, error: null, configPath: resolved };
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        state = {
            ...EMPTY_CONFIG,
            loaded: true,
            configPath: resolved,
            error: `Failed to load apps config: ${message}`
        };
        return { loaded: true, error: state.error, configPath: resolved };
    }
}

/**
 * Replace config in memory (tests only).
 * @param {unknown} raw
 */
function setAppsConfigForTests(raw) {
    const normalized = normalizeAppsConfig(raw);
    state = {
        ...normalized,
        loaded: true,
        configPath: '(test override)',
        error: null
    };
}

/** Reset loader state (tests). */
function resetAppsConfigForTests() {
    state = { ...EMPTY_CONFIG, loaded: false };
}

/**
 * @returns {typeof state}
 */
function getAppsConfig() {
    if (!state.loaded) {
        loadAppsConfigFromDisk();
    }
    return state;
}

/**
 * Serializable snapshot for IPC / renderer.
 * @returns {{ catalogGroups: CatalogGroup[], catalogWarning: string|null, error: string|null, integrations: object, assistant: object }}
 */
function getCatalogSnapshot() {
    const cfg = getAppsConfig();
    return {
        catalogGroups: cfg.catalogGroups,
        catalogWarning: cfg.catalogWarning,
        error: cfg.error,
        defaultBranchFallback: cfg.defaults.defaultBranchFallback,
        remoteCoverageBranchFallbacks: cfg.defaults.remoteCoverageBranchFallbacks,
        integrations: { ...cfg.integrations },
        assistant: { ...cfg.assistant }
    };
}

/**
 * Load config from the first existing candidate path (packaged + dev).
 * @param {string[]} candidates
 * @returns {{ loaded: boolean, error: string|null, configPath: string }}
 */
function loadAppsConfigFromCandidates(candidates) {
    const fs = getFs();
    const exists = (p) => Boolean(fs && fs.existsSync(p));
    const { resolveExistingAppsConfigPath } = require('./appsConfigPaths');
    const { configPath, found } = resolveExistingAppsConfigPath(candidates, exists);
    return loadAppsConfigFromDisk(found ? configPath : configPath || candidates[0]);
}

module.exports = {
    resolveAppsConfigPath,
    loadAppsConfigFromCandidates,
    loadAppsConfigFromDisk,
    setAppsConfigForTests,
    resetAppsConfigForTests,
    getAppsConfig,
    getCatalogSnapshot,
    normalizeAppsConfig
};