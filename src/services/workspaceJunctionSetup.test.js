const fs = require('fs');
const os = require('os');
const path = require('path');
const { getPrimaryApps, getSecondaryApps, repoFolderKeyFromUrl, normalizeAppJunctions } = require('../data/appsCatalog');

const {
    getJunctionProfileByRepoFolder,
    getJunctionsByRepoFolder,
    JUNCTION_PROFILE_CORE,
    JUNCTION_PROFILE_STANDARD,
    getSiblingBranchByRepo,
    getJunctionSpecsForProfile,
    getJunctionSpecsForLinks,
    getConfiguredJunctionLinkNames,
    getWorkspaceSiblingRepos,
    getWorkspaceJunctionProfile,
    deriveSiblingRepoUrl,
    resolveSiblingBranch,
    resolveSiblingBranchCandidates,
    isWorkspaceUIClone,
    isWorkspaceCatalogCoreClone,
    resolveWorkspaceSrcDir,
    junctionPointsToTarget,
    createJunction,
    removeJunction,
    setupWorkspaceUIJunctions,
    setupWorkspaceCatalogCoreJunctions
} = require('./workspaceJunctionSetup');

describe('workspaceJunctionSetup', () => {
    let tmpDir;

    beforeEach(() => {
        tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'workspace-junction-'));
    });

    afterEach(() => {
        try {
            fs.rmSync(tmpDir, { recursive: true, force: true });
        } catch {
            // ignore
        }
    });

    test('getWorkspaceSiblingRepos returns three official ExampleCore links', () => {
        const repos = getWorkspaceSiblingRepos();
        expect(repos).toHaveLength(3);
        expect(repos.map((r) => r.linkName)).toEqual(['lib-common', 'lib-framework', 'lib-track']);
    });

    test('getJunctionSpecsForProfile standard returns two links', () => {
        const repos = getJunctionSpecsForProfile(JUNCTION_PROFILE_STANDARD);
        expect(repos).toHaveLength(2);
        expect(repos.map((r) => r.linkName)).toEqual(['lib-common', 'lib-framework']);
    });

    describe('catalog junctions', () => {
        test('maps configured catalog apps to core or standard profiles', () => {
            const profiles = getJunctionProfileByRepoFolder();
            expect(profiles['example-core-ui']).toBe(JUNCTION_PROFILE_CORE);
            expect(profiles['example-book-ui']).toBe(JUNCTION_PROFILE_STANDARD);
            expect(profiles['example-batch-ui']).toBe(JUNCTION_PROFILE_STANDARD);
            expect(profiles['example-launchpad-ui']).toBeUndefined();
            expect(getJunctionProfileByRepoFolder().ExampleCommonUI).toBeUndefined();
            expect(getJunctionProfileByRepoFolder().ExampleFrameworkUI).toBeUndefined();
            expect(getJunctionProfileByRepoFolder().ExampleTrackUI).toBeUndefined();
        });

        test('getJunctionsByRepoFolder() matches catalog junctions arrays', () => {
            for (const app of [...getPrimaryApps(), ...getSecondaryApps()]) {
                const folder = repoFolderKeyFromUrl(app.url);
                const expected = normalizeAppJunctions(app.junctions);
                if (expected.length === 0) {
                    expect(getJunctionsByRepoFolder()[folder]).toBeUndefined();
                } else {
                    expect(getJunctionsByRepoFolder()[folder]).toEqual(expected);
                    expect(getConfiguredJunctionLinkNames(path.join(tmpDir, folder))).toEqual(
                        expected
                    );
                }
            }
        });

        test('getJunctionSpecsForLinks resolves registry entries', () => {
            const specs = getJunctionSpecsForLinks(['lib-common', 'lib-track', 'nope']);
            expect(specs.map((s) => s.linkName)).toEqual(['lib-common', 'lib-track']);
        });
    });

    describe('resolveSiblingBranch', () => {
        test('ExampleCommon follows UI branch developV2', () => {
            expect(resolveSiblingBranch('developV2', 'ExampleCommonUI')).toBe('developV2');
        });

        test('Framework uses develop when UI is developV2', () => {
            expect(resolveSiblingBranch('developV2', 'ExampleFrameworkUI')).toBe('develop');
            expect(getSiblingBranchByRepo().ExampleFrameworkUI).toBe('develop');
        });

        test('WeTrack uses develop-we when UI is developV2', () => {
            expect(resolveSiblingBranch('developV2', 'ExampleTrackUI')).toBe('develop-we');
        });

        test('candidates are deduplicated and ordered', () => {
            const candidates = resolveSiblingBranchCandidates('developV2', 'ExampleTrackUI');
            expect(candidates[0]).toBe('develop-we');
            expect(candidates).toContain('developV2');
            expect(new Set(candidates).size).toBe(candidates.length);
        });
    });

    describe('deriveSiblingRepoUrl', () => {
        test('derives HTTPS sibling URL from Core UI origin', () => {
            const url = deriveSiblingRepoUrl(
                'https://git.example.com/org/example-core-ui.git',
                'ExampleCommonUI'
            );
            expect(url).toBe('https://git.example.com/org/ExampleCommonUI.git');
        });

        test('derives HTTPS sibling URL from YouBook UI origin', () => {
            const url = deriveSiblingRepoUrl(
                'https://git.example.com/org/example-book-ui.git',
                'ExampleCommonUI'
            );
            expect(url).toBe('https://git.example.com/org/ExampleCommonUI.git');
        });

        test('derives SSH sibling URL from Core UI origin', () => {
            const url = deriveSiblingRepoUrl(
                'gitea@git.example.com:org/example-core-ui.git',
                'ExampleFrameworkUI'
            );
            expect(url).toBe('gitea@git.example.com:org/ExampleFrameworkUI.git');
        });

        test('falls back to default SSH base when origin missing', () => {
            const url = deriveSiblingRepoUrl(null, 'ExampleTrackUI');
            expect(url).toContain('ExampleTrackUI.git');
        });
    });

    describe('getWorkspaceJunctionProfile', () => {
        test('returns core for ExampleCore folder name', () => {
            const clonePath = path.join(tmpDir, 'example-core-ui');
            fs.mkdirSync(clonePath, { recursive: true });
            expect(getWorkspaceJunctionProfile(clonePath)).toBe(JUNCTION_PROFILE_CORE);
        });

        test('returns standard for catalog YouBook UI folder', () => {
            const clonePath = path.join(tmpDir, 'example-book-ui');
            fs.mkdirSync(clonePath, { recursive: true });
            expect(getWorkspaceJunctionProfile(clonePath)).toBe(JUNCTION_PROFILE_STANDARD);
        });

        test('returns standard from repo URL when folder name differs', () => {
            const clonePath = path.join(tmpDir, 'custom-checkout');
            fs.mkdirSync(clonePath, { recursive: true });
            expect(
                getWorkspaceJunctionProfile(
                    clonePath,
                    'https://git.example.com/org/example-operate-ui.git'
                )
            ).toBe(JUNCTION_PROFILE_STANDARD);
        });

        test('detects standard by jest config and gitignore lib-common', () => {
            const clonePath = path.join(tmpDir, 'MyApp');
            fs.mkdirSync(path.join(clonePath, 'source'), { recursive: true });
            fs.writeFileSync(path.join(clonePath, 'source', 'jest.config.js'), 'module.exports = {};');
            fs.writeFileSync(path.join(clonePath, '.gitignore'), 'source/lib-common/*\n');
            expect(getWorkspaceJunctionProfile(clonePath)).toBe(JUNCTION_PROFILE_STANDARD);
        });

        test('returns null for unrelated repos', () => {
            const clonePath = path.join(tmpDir, 'OtherApp');
            fs.mkdirSync(clonePath, { recursive: true });
            expect(getWorkspaceJunctionProfile(clonePath)).toBeNull();
        });
    });

    describe('isWorkspaceUIClone / isWorkspaceCatalogCoreClone', () => {
        test('isWorkspaceUIClone true for catalog and heuristic clones', () => {
            const corePath = path.join(tmpDir, 'example-core-ui');
            fs.mkdirSync(corePath, { recursive: true });
            expect(isWorkspaceUIClone(corePath)).toBe(true);
            expect(isWorkspaceCatalogCoreClone(corePath)).toBe(true);

            const bookPath = path.join(tmpDir, 'example-book-ui');
            fs.mkdirSync(bookPath, { recursive: true });
            expect(isWorkspaceUIClone(bookPath)).toBe(true);
            expect(isWorkspaceCatalogCoreClone(bookPath)).toBe(false);
        });

        test('returns false for unrelated repos', () => {
            const clonePath = path.join(tmpDir, 'OtherApp');
            fs.mkdirSync(clonePath, { recursive: true });
            expect(isWorkspaceUIClone(clonePath)).toBe(false);
            expect(isWorkspaceCatalogCoreClone(clonePath)).toBe(false);
        });
    });

    describe('resolveWorkspaceSrcDir', () => {
        test('prefers source/src when present', () => {
            const clonePath = path.join(tmpDir, 'example-core-ui');
            const nested = path.join(clonePath, 'source', 'src');
            const rootSrc = path.join(clonePath, 'src');
            fs.mkdirSync(nested, { recursive: true });
            fs.mkdirSync(rootSrc, { recursive: true });
            expect(resolveWorkspaceSrcDir(clonePath)).toBe(nested);
        });

        test('falls back to root src when source/src missing', () => {
            const clonePath = path.join(tmpDir, 'example-book-ui');
            const rootSrc = path.join(clonePath, 'src');
            fs.mkdirSync(rootSrc, { recursive: true });
            expect(resolveWorkspaceSrcDir(clonePath)).toBe(rootSrc);
        });

        test('uses catalog sourceRoot for ExampleDriver (source/UI/src)', () => {
            const clonePath = path.join(tmpDir, 'example-driver-ui');
            const uiSrc = path.join(clonePath, 'source', 'UI', 'src');
            const backend = path.join(clonePath, 'source', 'Backend');
            fs.mkdirSync(uiSrc, { recursive: true });
            fs.mkdirSync(backend, { recursive: true });
            expect(resolveWorkspaceSrcDir(clonePath)).toBe(uiSrc);
        });

        test('uses catalog sourceRoot components for ExampleTravel flat layout', () => {
            const clonePath = path.join(tmpDir, 'example-travel-ui');
            const components = path.join(clonePath, 'components');
            fs.mkdirSync(components, { recursive: true });
            expect(resolveWorkspaceSrcDir(clonePath)).toBe(path.resolve(components));
        });

        test('uses catalog sourceRoot components for ExampleDrive flat layout', () => {
            const clonePath = path.join(tmpDir, 'example-drive-ui');
            const components = path.join(clonePath, 'components');
            fs.mkdirSync(components, { recursive: true });
            expect(resolveWorkspaceSrcDir(clonePath)).toBe(path.resolve(components));
        });

        test('falls back to source/UI/src when catalog folder name differs', () => {
            const clonePath = path.join(tmpDir, 'SomeOtherClone');
            const uiSrc = path.join(clonePath, 'source', 'UI', 'src');
            fs.mkdirSync(uiSrc, { recursive: true });
            expect(resolveWorkspaceSrcDir(clonePath)).toBe(uiSrc);
        });
    });

    describe('createJunction', () => {
        test('skips on non-Windows platforms', () => {
            const original = process.platform;
            Object.defineProperty(process, 'platform', { value: 'linux' });
            const result = createJunction('/tmp/link', '/tmp/target');
            Object.defineProperty(process, 'platform', { value: original });
            expect(result.success).toBe(false);
            expect(result.message).toMatch(/only supported on Windows/i);
        });

        test('creates junction on Windows when target exists', () => {
            if (process.platform !== 'win32') {
                return;
            }

            const target = path.join(tmpDir, 'target-dir');
            const link = path.join(tmpDir, 'src', 'lib-common');
            fs.mkdirSync(target, { recursive: true });
            fs.mkdirSync(path.dirname(link), { recursive: true });

            const result = createJunction(link, target);
            expect(result.success).toBe(true);
            expect(fs.existsSync(link)).toBe(true);
            expect(junctionPointsToTarget(link, target)).toBe(true);

            const second = createJunction(link, target);
            expect(second.success).toBe(true);
            expect(second.message).toMatch(/already exists/i);
        });
    });

    describe('setupWorkspaceUIJunctions', () => {
        test('skips when catalog has no junctions for the app', async () => {
            const clonePath = path.join(tmpDir, 'example-launchpad-ui');
            fs.mkdirSync(path.join(clonePath, 'src'), { recursive: true });

            const runGitCommand = jest.fn();
            const result = await setupWorkspaceUIJunctions(clonePath, { runGitCommand });

            expect(result.skipped).toBe(true);
            expect(result.success).toBe(true);
            expect(result.message).toMatch(/no junctions configured/i);
            expect(result.profile).toBeNull();
            expect(result.links).toHaveLength(0);
            expect(runGitCommand).not.toHaveBeenCalled();
        });

        test('skips non-workspace clones', async () => {
            const clonePath = path.join(tmpDir, 'OtherRepo');
            fs.mkdirSync(clonePath, { recursive: true });

            const result = await setupWorkspaceUIJunctions(clonePath, {
                runGitCommand: jest.fn()
            });

            expect(result.skipped).toBe(true);
            expect(result.success).toBe(true);
            expect(result.profile).toBeNull();
            expect(result.message).toMatch(/no junctions configured/i);
        });

        test('creates three junctions for ExampleCore when sibling targets exist', async () => {
            if (process.platform !== 'win32') {
                return;
            }

            const parent = tmpDir;
            const clonePath = path.join(parent, 'example-core-ui');
            fs.mkdirSync(path.join(clonePath, 'source', 'src'), { recursive: true });
            fs.writeFileSync(path.join(clonePath, '.gitignore'), 'source/lib-common/*\n');

            for (const spec of getWorkspaceSiblingRepos()) {
                const target = path.join(parent, spec.repoName, ...spec.targetSubPath);
                fs.mkdirSync(target, { recursive: true });
            }

            const runGitCommand = jest.fn().mockImplementation((args) => {
                if (args[0] === 'rev-parse') {
                    const branch =
                        args[1] === '--abbrev-ref'
                            ? 'develop-we'
                            : 'abc1234';
                    return Promise.resolve({ success: true, stdout: `${branch}\n`, stderr: '' });
                }
                return Promise.resolve({ success: true, stdout: '', stderr: '' });
            });

            const result = await setupWorkspaceUIJunctions(clonePath, {
                branch: 'developV2',
                repoUrl: 'gitea@git.example.com:org/example-core-ui.git',
                runGitCommand,
            });

            expect(result.skipped).toBe(false);
            expect(result.profile).toBe(JUNCTION_PROFILE_CORE);
            expect(result.links).toHaveLength(3);
            expect(result.links.every((l) => l.success)).toBe(true);
            expect(result.siblingBranches).toHaveLength(3);

            const frameworkCheckout = runGitCommand.mock.calls.find(
                (c) => c[0][1] === '-f' && c[0][2] === 'develop'
            );
            expect(frameworkCheckout).toBeDefined();

            const weTrackCheckout = runGitCommand.mock.calls.find(
                (c) => c[0][1] === '-f' && c[0][2] === 'develop-we'
            );
            expect(weTrackCheckout).toBeDefined();

            for (const spec of getWorkspaceSiblingRepos()) {
                const link = path.join(clonePath, 'source', 'src', spec.linkName);
                expect(fs.existsSync(link)).toBe(true);
            }
        });

        test('checks out develop for Framework when UI is developV2 (no developV2 on Framework)', async () => {
            if (process.platform !== 'win32') {
                return;
            }
            const parent = tmpDir;
            const clonePath = path.join(parent, 'example-core-ui');
            fs.mkdirSync(path.join(clonePath, 'source', 'src'), { recursive: true });

            const frameworkTarget = path.join(parent, 'ExampleFrameworkUI', 'source', 'src');
            fs.mkdirSync(frameworkTarget, { recursive: true });

            const attempts = [];
            const runGitCommand = jest.fn().mockImplementation((args, cwd) => {
                if (args[0] === 'checkout' && args[1] === '-f') {
                    attempts.push({ branch: args[2], cwd: path.basename(cwd) });
                }
                if (args[0] === 'rev-parse' && args[1] === '--abbrev-ref') {
                    return Promise.resolve({ success: true, stdout: 'develop\n', stderr: '' });
                }
                if (args[0] === 'rev-parse' && args[1] === '--short') {
                    return Promise.resolve({ success: true, stdout: '29619c5\n', stderr: '' });
                }
                return Promise.resolve({ success: true, stdout: '', stderr: '' });
            });

            const result = await setupWorkspaceUIJunctions(clonePath, {
                branch: 'developV2',
                runGitCommand,
            });

            const frameworkSibling = result.siblingBranches.find(
                (s) => s.repoName === 'ExampleFrameworkUI'
            );
            expect(frameworkSibling).toBeDefined();
            expect(frameworkSibling.expectedBranch).toBe('develop');
            expect(attempts.some((a) => a.branch === 'develop' && a.cwd === 'ExampleFrameworkUI')).toBe(
                true
            );
            expect(attempts.some((a) => a.branch === 'developV2' && a.cwd === 'ExampleFrameworkUI')).toBe(
                false
            );
        });

        test('warns and re-points junction when link targets wrong directory', async () => {
            if (process.platform !== 'win32') {
                return;
            }

            const parent = tmpDir;
            const clonePath = path.join(parent, 'example-core-ui');
            const srcDir = path.join(clonePath, 'source', 'src');
            fs.mkdirSync(srcDir, { recursive: true });

            const commonTarget = path.join(parent, 'ExampleCommonUI', 'source', 'src');
            const wrongTarget = path.join(parent, 'wrong-common');
            fs.mkdirSync(commonTarget, { recursive: true });
            fs.mkdirSync(wrongTarget, { recursive: true });

            const linkPath = path.join(srcDir, 'lib-common');
            createJunction(linkPath, wrongTarget);

            const runGitCommand = jest.fn().mockImplementation((args) => {
                if (args[0] === 'rev-parse' && args[1] === '--abbrev-ref') {
                    return Promise.resolve({ success: true, stdout: 'developV2\n', stderr: '' });
                }
                if (args[0] === 'rev-parse' && args[1] === '--short') {
                    return Promise.resolve({ success: true, stdout: '7fba6e28\n', stderr: '' });
                }
                return Promise.resolve({ success: true, stdout: '', stderr: '' });
            });

            const result = await setupWorkspaceUIJunctions(clonePath, {
                branch: 'developV2',
                runGitCommand,
            });

            expect(result.warnings.some((w) => /re-pointed/i.test(w))).toBe(true);
            expect(junctionPointsToTarget(linkPath, commonTarget)).toBe(true);
        });

        test('creates two junctions for YouBook UI under root src when sibling targets exist', async () => {
            if (process.platform !== 'win32') {
                return;
            }

            const parent = tmpDir;
            const clonePath = path.join(parent, 'example-book-ui');
            fs.mkdirSync(path.join(clonePath, 'src'), { recursive: true });

            for (const spec of getJunctionSpecsForProfile(JUNCTION_PROFILE_STANDARD)) {
                const target = path.join(parent, spec.repoName, ...spec.targetSubPath);
                fs.mkdirSync(target, { recursive: true });
            }

            const runGitCommand = jest.fn().mockResolvedValue({ success: true, stdout: '', stderr: '' });

            const result = await setupWorkspaceUIJunctions(clonePath, {
                branch: 'develop',
                repoUrl: 'gitea@git.example.com:org/example-book-ui.git',
                runGitCommand
            });

            expect(result.skipped).toBe(false);
            expect(result.profile).toBe(JUNCTION_PROFILE_STANDARD);
            expect(result.links).toHaveLength(2);
            expect(result.links.every((l) => l.success)).toBe(true);
            expect(fs.existsSync(path.join(clonePath, 'src', 'lib-common'))).toBe(true);
            expect(fs.existsSync(path.join(clonePath, 'src', 'lib-framework'))).toBe(true);
            expect(fs.existsSync(path.join(clonePath, 'src', 'lib-track'))).toBe(false);
        });

        test('setupWorkspaceCatalogCoreJunctions is an alias', async () => {
            const clonePath = path.join(tmpDir, 'OtherRepo');
            fs.mkdirSync(clonePath, { recursive: true });
            expect(setupWorkspaceCatalogCoreJunctions).toBe(setupWorkspaceUIJunctions);
        });

        test('warns and continues when sibling clone fails', async () => {
            if (process.platform !== 'win32') {
                return;
            }

            const clonePath = path.join(tmpDir, 'example-core-ui');
            fs.mkdirSync(path.join(clonePath, 'source', 'src'), { recursive: true });
            fs.writeFileSync(path.join(clonePath, '.gitignore'), 'lib-common\n');

            const runGitCommand = jest.fn().mockResolvedValue({
                success: false,
                stdout: '',
                stderr: 'auth failed'
            });

            const result = await setupWorkspaceUIJunctions(clonePath, {
                branch: 'develop',
                runGitCommand,
            });

            expect(result.warnings.length).toBeGreaterThan(0);
            expect(result.links.some((l) => !l.success)).toBe(true);
        });
    });
});
