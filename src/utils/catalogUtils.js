/**
 * Renderer-safe catalog helpers (no filesystem access).
 * @param {{ defaultBranch?: string }|null|undefined} app
 * @param {string} [fallback='main']
 * @returns {string}
 */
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

function resolveAppDefaultBranch(app, fallback = 'main') {
    const branch = typeof app?.defaultBranch === 'string' ? app.defaultBranch.trim() : '';
    return branch || fallback;
}

/**
 * @param {{ catalogGroups?: Array<{ apps?: object[] }> }} catalog
 * @returns {object[]}
 */
function flattenCatalogApps(catalog) {
    const groups = catalog?.catalogGroups || [];
    return groups.flatMap((g) => g.apps || []);
}

/**
 * @param {{ defaultBranch?: string }|null|undefined} app
 * @param {string} defaultFallback
 * @param {string[]} remoteFallbacks
 * @returns {string[]}
 */
function resolveRemoteCoverageBranches(app, defaultFallback, remoteFallbacks) {
    const preferred = resolveAppDefaultBranch(app, defaultFallback);
    const out = [preferred];
    for (const branch of remoteFallbacks || []) {
        if (!out.includes(branch)) {
            out.push(branch);
        }
    }
    return out;
}

module.exports = {
    repoFolderKeyFromUrl,
    resolveAppDefaultBranch,
    flattenCatalogApps,
    resolveRemoteCoverageBranches
};