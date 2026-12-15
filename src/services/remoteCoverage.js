const {
    resolveAppDefaultBranch,
    resolveRemoteCoverageBranches
} = require('../utils/catalogUtils');

/**
 * Coerce a Jest summary field to a finite count (missing or invalid → 0).
 * @param {unknown} n
 * @returns {number}
 */
function toTestCount(n) {
    const v = Number(n);
    return Number.isFinite(v) ? v : 0;
}

/**
 * Sum passed/failed/total for catalog apps whose Super Dashboard row loaded.
 * @param {Array<{ name: string }>} apps
 * @param {Record<string, string>} rowStatus
 * @param {Record<string, { tests?: { passedTests?: number, failedTests?: number, totalTests?: number } }>} remoteMetrics
 * @returns {{ passedTests: number, failedTests: number, totalTests: number }}
 */
function sumLoadedTestCounts(apps, rowStatus, remoteMetrics) {
    let passedTests = 0;
    let failedTests = 0;
    let totalTests = 0;
    for (const app of apps) {
        if (rowStatus[app.name] !== 'loaded') continue;
        const tests = remoteMetrics[app.name]?.tests;
        passedTests += toTestCount(tests?.passedTests);
        failedTests += toTestCount(tests?.failedTests);
        totalTests += toTestCount(tests?.totalTests);
    }
    return { passedTests, failedTests, totalTests };
}

/**
 * Sum covered/total for one metric over apps whose Super Dashboard row loaded.
 * @param {Array<{ name: string }>} apps
 * @param {Record<string, string>} rowStatus
 * @param {Record<string, object>} remoteMetrics
 * @param {'lines'|'statements'|'branches'} metric
 * @returns {{ covered: number, total: number, pct: number }}
 */
function sumLoadedCoverage(apps, rowStatus, remoteMetrics, metric) {
    let covered = 0;
    let total = 0;
    for (const app of apps) {
        if (rowStatus[app.name] !== 'loaded') continue;
        const block = remoteMetrics[app.name]?.[metric];
        if (!block || block.total == null) continue;
        covered += toTestCount(block.covered);
        total += toTestCount(block.total);
    }
    return { covered, total, pct: total > 0 ? Math.round((covered / total) * 1000) / 10 : 0 };
}

/**
 * Saved git credentials from localStorage, or null.
 * @returns {{ username: string, token: string } | null}
 */
function getSavedGitCredentials() {
    try {
        const saved = localStorage.getItem('git_credentials');
        return saved ? JSON.parse(saved) : null;
    } catch {
        return null;
    }
}

/**
 * Fetch remote coverage for a catalog app.
 * @param {{ url: string, defaultBranch?: string }} app
 * @param {{ defaultBranchFallback?: string, remoteCoverageBranchFallbacks?: string[] }} [catalogOpts]
 * @returns {Promise<object|null>}
 */
async function fetchAppCoverage(app, catalogOpts = {}) {
    const fallback = catalogOpts.defaultBranchFallback || 'main';
    const remoteFallbacks = catalogOpts.remoteCoverageBranchFallbacks || ['main', 'develop'];
    const branches = resolveRemoteCoverageBranches(app, fallback, remoteFallbacks);
    const result = await window.electronAPI.fetchRemoteCoverage(
        app.url,
        getSavedGitCredentials(),
        branches
    );
    if (!(result.success && result.data?.coverage)) return null;
    const cov = result.data.coverage;
    return {
        lines: cov.lines,
        statements: cov.statements,
        branches: cov.branches,
        branch: result.branch,
        generatedAt: result.data.generatedAt,
        tests: result.data.tests
    };
}

module.exports = {
    getSavedGitCredentials,
    fetchAppCoverage,
    sumLoadedTestCounts,
    sumLoadedCoverage,
    toTestCount,
    resolveAppDefaultBranch,
    resolveRemoteCoverageBranches
};