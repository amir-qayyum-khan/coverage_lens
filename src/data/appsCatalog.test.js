const {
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
} = require('./appsCatalog');

describe('appsCatalog', () => {
    const primaryApps = () => getPrimaryApps();
    const secondaryApps = () => getSecondaryApps();

    test('repoFolderKeyFromUrl strips .git and returns basename', () => {
        expect(repoFolderKeyFromUrl('https://git.example.com/org/example-book-ui.git')).toBe('example-book-ui');
        expect(repoFolderKeyFromUrl('')).toBe('');
    });

    test('normalizeAppJunctions keeps known unique link names', () => {
        expect(normalizeAppJunctions(['lib-common', 'lib-framework', 'lib-common', 'nope'])).toEqual([
            'lib-common',
            'lib-framework'
        ]);
        expect(normalizeAppJunctions(null)).toEqual([]);
    });

    test('normalizeAppSourceRoot normalizes and rejects unsafe paths', () => {
        expect(normalizeAppSourceRoot('source/UI/src')).toBe('source/UI/src');
        expect(normalizeAppSourceRoot('  source\\UI\\src  ')).toBe('source/UI/src');
        expect(normalizeAppSourceRoot('.')).toBe('.');
        expect(normalizeAppSourceRoot('./')).toBe('.');
        expect(normalizeAppSourceRoot('../etc')).toBeNull();
        expect(normalizeAppSourceRoot('foo/./bar')).toBeNull();
        expect(normalizeAppSourceRoot('C:/abs')).toBeNull();
        expect(normalizeAppSourceRoot('')).toBeNull();
        expect(normalizeAppSourceRoot(null)).toBeNull();
    });

    test('selected apps declare expected junctions', () => {
        const byName = Object.fromEntries(
            [...primaryApps(), ...secondaryApps()].map((a) => [a.name, normalizeAppJunctions(a.junctions)])
        );
        const standard = getJunctionStandardLinkNames();
        const core = getJunctionCoreLinkNames();

        expect(byName.ExampleOperate).toEqual(standard);
        expect(byName.ExampleBook).toEqual(standard);
        expect(byName.ExampleApply).toEqual(standard);
        expect(byName.ExampleCore).toEqual(core);
        expect(byName['ExampleCertStack']).toEqual(standard);
        expect(byName.ExampleCert).toEqual(standard);
        expect(byName.ExampleBatch).toEqual(standard);
        expect(byName.ExampleDriver).toEqual(standard);

        expect(byName.ExampleLaunchpad).toEqual([]);
        expect(byName.ExampleTrack).toEqual([]);
        expect(byName.ExampleCommon).toEqual([]);
        expect(byName.ExampleFramework).toEqual([]);
    });

    test('ExampleDriver declares nested sourceRoot', () => {
        const driverCom = secondaryApps().find((a) => a.name === 'ExampleDriver');
        expect(driverCom).toBeDefined();
        expect(normalizeAppSourceRoot(driverCom.sourceRoot)).toBe('source/UI/src');
    });

    test('only scoped travel/drive apps opt into Jest source-root scoping', () => {
        const youTravel = primaryApps().find((a) => a.name === 'ExampleTravel');
        const youDrive = primaryApps().find((a) => a.name === 'ExampleDrive');
        expect(youTravel.scopeJestToSourceRoot).toBe(true);
        expect(youDrive.scopeJestToSourceRoot).toBe(true);
    });

    test('resolveAppDefaultBranch falls back to config default', () => {
        expect(resolveAppDefaultBranch(null)).toBe(getDefaultBranchFallback());
        expect(resolveAppDefaultBranch({})).toBe(getDefaultBranchFallback());
        expect(resolveAppDefaultBranch({ defaultBranch: '  feature/x  ' })).toBe('feature/x');
    });

    test('resolveRemoteCoverageBranches prefers catalog default then fallbacks', () => {
        const youTravel = primaryApps().find((a) => a.name === 'ExampleTravel');
        const launchpad = primaryApps().find((a) => a.name === 'ExampleLaunchpad');
        expect(resolveRemoteCoverageBranches(youTravel)).toEqual(['develop', 'main']);
        expect(resolveRemoteCoverageBranches(launchpad)).toEqual(['main', 'develop']);
    });

    test('buildJunctionsByRepoFolder maps URL basenames for apps with junctions', () => {
        const map = buildJunctionsByRepoFolder();
        const standard = getJunctionStandardLinkNames();
        const core = getJunctionCoreLinkNames();
        expect(map['example-book-ui']).toEqual(standard);
        expect(map['example-core-ui']).toEqual(core);
        expect(map['example-common-ui']).toBeUndefined();
    });

    test('buildSourceRootByRepoFolder maps catalog overrides', () => {
        const map = buildSourceRootByRepoFolder();
        expect(map['example-driver-ui']).toBe('source/UI/src');
        expect(map['example-travel-ui']).toBe('components');
        expect(map['example-core-ui']).toBeUndefined();
    });

    test('buildJestSourceScopeByRepoFolder maps only flagged apps', () => {
        const map = buildJestSourceScopeByRepoFolder();
        expect(map['example-travel-ui']).toBe('components');
        expect(map['example-drive-ui']).toBe('components');
        expect(map['example-book-ui']).toBeUndefined();
    });

    test('catalog URL basenames are unique', () => {
        const keys = [...primaryApps(), ...secondaryApps()].map((a) => repoFolderKeyFromUrl(a.url));
        expect(new Set(keys).size).toBe(keys.length);
    });
});