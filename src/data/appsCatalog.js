/** Catalog apps shown on Dashboard and Super Dashboard */

/** Standard Example UI links (CommonUI + Framework). */
const JUNCTIONS_STANDARD = ['we-common', 'we-framework'];

/** CoreUI links (includes WeTrack). */
const JUNCTIONS_CORE = ['we-common', 'we-framework', 'we-track'];

/** Catalog fallback when an app omits defaultBranch. */
const DEFAULT_BRANCH_FALLBACK = 'developV2';

const YOU_APPS = [
    {
        name: 'LaunchpadUI',
        url: 'https://git.example.com/Example/ExampleDRTPortalsLaunchpadUI.git',
        defaultBranch: 'developV2'
    },
    {
        name: 'YouTravelUI',
        url: 'https://git.example.com/Example/ExampleDRTYouTravelUI.git',
        // Analyze/test components/; Jest config and package.json stay at clone root.
        // scopeJestToSourceRoot is clone-and-test only (union collectCoverageFrom + tests under sourceRoot).
        // Analyzer sourceRoot is separate — do not set this flag on CoreUI or DriverCom.
        sourceRoot: 'components',
        scopeJestToSourceRoot: true,
        defaultBranch: 'develop'
    },
    {
        name: 'YouOperateUI',
        url: 'https://git.example.com/Example/ExampleDRTYouOperateUI.git',
        junctions: [...JUNCTIONS_STANDARD],
        defaultBranch: 'developV2'
    },
    {
        name: 'YouBookUI',
        url: 'https://git.example.com/Example/ExampleDRTYouBookUI.git',
        junctions: [...JUNCTIONS_STANDARD],
        defaultBranch: 'developV2'
    },
    {
        name: 'YouDriveUI',
        url: 'https://git.example.com/Example/ExampleDRTYouDriveUI.git',
        // Analyze/test components/; Jest config and package.json stay at clone root.
        // scopeJestToSourceRoot is clone-and-test only (union collectCoverageFrom + tests under sourceRoot).
        // Analyzer sourceRoot is separate — do not set this flag on CoreUI or DriverCom.
        sourceRoot: 'components',
        scopeJestToSourceRoot: true,
        defaultBranch: 'develop'
    },
    {
        name: 'YouDriveAdminUI',
        url: 'https://git.example.com/Example/ExampleDRTYouDriveAdminUI.git',
        defaultBranch: 'developV2'
    },
    {
        name: 'YouCertUI',
        url: 'https://git.example.com/Example/ExampleDRTYouCertUI.git',
        defaultBranch: 'developV2'
    },
    {
        name: 'YouApplyUI',
        url: 'https://git.example.com/Example/ExampleDRTYouApply.git',
        junctions: [...JUNCTIONS_STANDARD],
        defaultBranch: 'developV2'
    }
];

const WE_APPS = [
    {
        name: 'CoreUI',
        url: 'https://git.example.com/Example/ExampleDRTCoreUI.git',
        junctions: [...JUNCTIONS_CORE],
        defaultBranch: 'developV2'
    },
    {
        name: 'WeCertNEMT-UI',
        url: 'https://git.example.com/Example/ExampleDRTWeCertNEMT-UI.git',
        junctions: [...JUNCTIONS_STANDARD],
        defaultBranch: 'developV2'
    },
    {
        name: 'WeTrackUI',
        url: 'https://git.example.com/Example/ExampleDRTWeTrackUI.git',
        defaultBranch: 'develop-we'
    },
    {
        name: 'CertUI',
        url: 'https://git.example.com/Example/ExampleDRTCertUI.git',
        junctions: [...JUNCTIONS_STANDARD],
        defaultBranch: 'developV2'
    },
    {
        name: 'CommonUI',
        url: 'https://git.example.com/Example/ExampleDRTCommonUI.git',
        defaultBranch: 'developV2'
    },
    {
        name: 'TravelmateWeUI',
        url: 'https://git.example.com/Example/ExampleDRTTravelmateWeUI.git',
        junctions: [...JUNCTIONS_STANDARD],
        defaultBranch: 'develop'
    },
    {
        name: 'BatchSchedulingAgentUI',
        url: 'https://git.example.com/Example/ExampleDRTBatchSchedulingAgentUI.git',
        junctions: [...JUNCTIONS_STANDARD],
        defaultBranch: 'developV2'
    },
    {
        name: 'FrameworkUI',
        url: 'https://git.example.com/Example/ExampleFrameworkUI.git',
        defaultBranch: 'developV2'
    },
    {
        name: 'DriverCom',
        url: 'https://git.example.com/Example/ExampleDRTDriverCom.git',
        junctions: [...JUNCTIONS_STANDARD],
        sourceRoot: 'source/UI/src',
        defaultBranch: 'developV2'
    }
];

/**
 * Folder name produced by git clone (basename of repo URL without .git)
 * @param {string} repoUrl
 * @returns {string}
 */
function repoFolderKeyFromUrl(repoUrl) {
    const trimmed = String(repoUrl || '').replace(/\.git$/i, '').replace(/\/$/, '');
    const parts = trimmed.split('/').filter(Boolean);
    return parts.length ? parts[parts.length - 1] : '';
}

/**
 * Resolve catalog defaultBranch (fallback developV2).
 * @param {{ defaultBranch?: string }|null|undefined} app
 * @returns {string}
 */
function resolveAppDefaultBranch(app) {
    const branch = typeof app?.defaultBranch === 'string' ? app.defaultBranch.trim() : '';
    return branch || DEFAULT_BRANCH_FALLBACK;
}

/**
 * Ordered Gitea branches to try when fetching Super Dashboard unit-test summaries.
 * Prefers the app catalog defaultBranch, then common Example fallbacks.
 * @param {{ defaultBranch?: string }|null|undefined} app
 * @returns {string[]}
 */
function resolveRemoteCoverageBranches(app) {
    const preferred = resolveAppDefaultBranch(app);
    const FALLBACKS = ['developV2', 'develop'];
    const out = [preferred];
    for (const branch of FALLBACKS) {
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
    const allowed = new Set(['we-common', 'we-framework', 'we-track']);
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
 * Use `.` or `./` for flat layouts where the clone root is the source tree.
 * Rejects absolute paths and path traversal.
 * @param {unknown} sourceRoot
 * @returns {string|null} Forward-slash relative path (`.` for project root), or null if invalid/empty
 */
function normalizeAppSourceRoot(sourceRoot) {
    if (typeof sourceRoot !== 'string') {
        return null;
    }
    const trimmed = sourceRoot.trim().replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
    if (!trimmed) {
        return null;
    }
    // `./` strips to `.` via trailing-slash removal; keep explicit project-root marker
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
    for (const app of [...YOU_APPS, ...WE_APPS]) {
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
    for (const app of [...YOU_APPS, ...WE_APPS]) {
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
 * Only apps with scopeJestToSourceRoot: true (YouDrive/YouTravel). Analyzer-only
 * sourceRoot (DriverCom, CoreUI) must not appear here — that would widen coverage.
 * @returns {Record<string, string>}
 */
function buildJestSourceScopeByRepoFolder() {
    const map = {};
    for (const app of [...YOU_APPS, ...WE_APPS]) {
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
    YOU_APPS,
    WE_APPS,
    JUNCTIONS_STANDARD,
    JUNCTIONS_CORE,
    DEFAULT_BRANCH_FALLBACK,
    repoFolderKeyFromUrl,
    resolveAppDefaultBranch,
    resolveRemoteCoverageBranches,
    normalizeAppJunctions,
    normalizeAppSourceRoot,
    buildJunctionsByRepoFolder,
    buildSourceRootByRepoFolder,
    buildJestSourceScopeByRepoFolder
};
