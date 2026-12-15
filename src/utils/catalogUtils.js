/**
 * Renderer-safe catalog helpers (no filesystem access).
 * @param {{ defaultBranch?: string }|null|undefined} app
 * @param {string} [fallback='main']
 * @returns {string}
 */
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
    resolveAppDefaultBranch,
    flattenCatalogApps,
    resolveRemoteCoverageBranches
};