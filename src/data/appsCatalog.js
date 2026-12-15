const { getAppsConfig } = require('./appsConfigLoader');

/**
 * @returns {import('./appsConfigLoader').CatalogGroup[]}
 */
function getCatalogGroups() {
    return getAppsConfig().catalogGroups;
}

/**
 * Flat list of every catalog app across groups.
 * @returns {import('./appsConfigLoader').CatalogApp[]}
 */
function getAllCatalogApps() {
    return getCatalogGroups().flatMap((g) => g.apps);
}

/**
 * First catalog group apps (legacy primary / "You" column).
 * @returns {import('./appsConfigLoader').CatalogApp[]}
 */
function getPrimaryApps() {
    const groups = getCatalogGroups();
    return groups[0] ? groups[0].apps : [];
}

/**
 * Second catalog group apps (legacy secondary / "We" column).
 * @returns {import('./appsConfigLoader').CatalogApp[]}
 */
function getSecondaryApps() {
    const groups = getCatalogGroups();
    return groups[1] ? groups[1].apps : [];
}

function getJunctionStandardLinkNames() {
    return getAppsConfig().junction.standardLinkNames;
}

function getJunctionCoreLinkNames() {
    return getAppsConfig().junction.coreLinkNames;
}

function getDefaultBranchFallback() {
    return getAppsConfig().defaults.defaultBranchFallback;
}

function getRemoteCoverageBranchFallbacks() {
    return getAppsConfig().defaults.remoteCoverageBranchFallbacks;
}

function getAllowedJunctionLinkNames() {
    const specs = getAppsConfig().junction.specs;
    return new Set(specs.map((s) => s.linkName));
}

/**
 * Folder name produced by git clone (basename of repo URL without .git)
 * @param {string} repoUrl
 * @returns {string}
 */
function repoFolderKeyFromUrl(repoUrl) {
    const trimmed = String(repoUrl || '')
        .replace(/\.git$/i, '')
        .replace(/\/$/, '');
    const parts = trimmed.split('/').filter(Boolean);
    return parts.length ? parts[parts.length - 1] : '';
}

/**
 * Resolve catalog defaultBranch (fallback from config).
 * @param {{ defaultBranch?: string }|null|undefined} app
 * @returns {string}
 */
function resolveAppDefaultBranch(app) {
    const branch = typeof app?.defaultBranch === 'string' ? app.defaultBranch.trim() : '';
    return branch || getDefaultBranchFallback();
}

/**
 * Ordered remote branches to try when fetching Super Dashboard unit-test summaries.
 * @param {{ defaultBranch?: string }|null|undefined} app
 * @returns {string[]}
 */
function resolveRemoteCoverageBranches(app) {
    const preferred = resolveAppDefaultBranch(app);
    const out = [preferred];
    for (const branch of getRemoteCoverageBranchFallbacks()) {
        if (!out.includes(branch)) {
            out.push(branch);
        }
    }
    return out;
}

/**
 * Normalize catalog junctions to a unique list of known link names.
 * @param {unknown} junctions
 * @returns {string[]}
 */
function normalizeAppJunctions(junctions) {
    if (!Array.isArray(junctions)) {
        return [];
    }
    const allowed = getAllowedJunctionLinkNames();
    const out = [];
    for (const name of junctions) {
        if (typeof name === 'string' && allowed.has(name) && !out.includes(name)) {
            out.push(name);
        }
    }
    return out;
}

/**
 * Normalize optional catalog sourceRoot (relative path from clone root).
 * @param {unknown} sourceRoot
 * @returns {string|null}
 */
function normalizeAppSourceRoot(sourceRoot) {
    if (typeof sourceRoot !== 'string') {
        return null;
    }
    const trimmed = sourceRoot
        .trim()
        .replace(/\\/g, '/')
        .replace(/^\/+|\/+$/g, '');
    if (!trimmed) {
        return null;
    }
    if (trimmed === '.') {
        return '.';
    }
    if (trimmed.includes(':') || trimmed.split('/').some((seg) => seg === '..' || seg === '.')) {
        return null;
    }
    return trimmed;
}

/**
 * Build repo folder basename → junction link names from the apps catalog.
 * @returns {Record<string, string[]>}
 */
function buildJunctionsByRepoFolder() {
    const map = {};
    for (const app of getAllCatalogApps()) {
        const folder = repoFolderKeyFromUrl(app.url);
        if (!folder) {
            continue;
        }
        const links = normalizeAppJunctions(app.junctions);
        if (links.length > 0) {
            map[folder] = links;
        }
    }
    return map;
}

/**
 * Build repo folder basename → relative source root from the apps catalog.
 * @returns {Record<string, string>}
 */
function buildSourceRootByRepoFolder() {
    const map = {};
    for (const app of getAllCatalogApps()) {
        const folder = repoFolderKeyFromUrl(app.url);
        if (!folder) {
            continue;
        }
        const root = normalizeAppSourceRoot(app.sourceRoot);
        if (root) {
            map[folder] = root;
        }
    }
    return map;
}

/**
 * Build repo folder basename → sourceRoot for clone-and-test Jest scoping.
 * @returns {Record<string, string>}
 */
function buildJestSourceScopeByRepoFolder() {
    const map = {};
    for (const app of getAllCatalogApps()) {
        if (app.scopeJestToSourceRoot !== true) {
            continue;
        }
        const folder = repoFolderKeyFromUrl(app.url);
        if (!folder) {
            continue;
        }
        const root = normalizeAppSourceRoot(app.sourceRoot);
        if (root) {
            map[folder] = root;
        }
    }
    return map;
}

module.exports = {
    getCatalogGroups,
    getAllCatalogApps,
    getPrimaryApps,
    getSecondaryApps,
    getJunctionStandardLinkNames,
    getJunctionCoreLinkNames,
    getDefaultBranchFallback,
    repoFolderKeyFromUrl,
    resolveAppDefaultBranch,
    resolveRemoteCoverageBranches,
    normalizeAppJunctions,
    normalizeAppSourceRoot,
    buildJunctionsByRepoFolder,
    buildSourceRootByRepoFolder,
    buildJestSourceScopeByRepoFolder
};