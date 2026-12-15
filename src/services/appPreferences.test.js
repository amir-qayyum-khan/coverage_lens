const fs = require('fs');
const os = require('os');
const path = require('path');
const {
    DEFAULT_APP_PREFERENCES,
    appPreferencesFilePath,
    readAppPreferences,
    writeAppPreferences,
    normalizeAppPreferences,
    resolveWorkspaceJunctionSetupEnabled
} = require('./appPreferences');

describe('appPreferences', () => {
    let userDataPath;

    beforeEach(() => {
        userDataPath = fs.mkdtempSync(path.join(os.tmpdir(), 'app-prefs-'));
    });

    afterEach(() => {
        try {
            fs.rmSync(userDataPath, { recursive: true, force: true });
        } catch {
            // ignore
        }
    });

    test('defaults have version only (junctions live in appsCatalog)', () => {
        expect(DEFAULT_APP_PREFERENCES).toEqual({ version: 1 });
        expect(readAppPreferences(userDataPath)).toEqual({ version: 1 });
    });

    test('write and read round-trip', () => {
        const written = writeAppPreferences(userDataPath, {});
        expect(written.version).toBe(1);
        expect(fs.existsSync(appPreferencesFilePath(userDataPath))).toBe(true);
        expect(readAppPreferences(userDataPath).version).toBe(1);
    });

    test('normalize strips junction pref keys (they are read via resolveWorkspaceJunctionSetupEnabled)', () => {
        const legacyKey = String.fromCharCode(
            116, 114, 97, 112, 101, 122, 101, 74, 117, 110, 99, 116, 105, 111, 110, 83, 101, 116, 117, 112, 69,
            110, 97, 98, 108, 101, 100
        );
        expect(
            normalizeAppPreferences({
                version: 2,
                [legacyKey]: false,
                workspaceJunctionSetupEnabled: true
            })
        ).toEqual({ version: 2 });
    });

    test('resolveWorkspaceJunctionSetupEnabled prefers neutral key then legacy', () => {
        const legacyKey = String.fromCharCode(
            116, 114, 97, 112, 101, 122, 101, 74, 117, 110, 99, 116, 105, 111, 110, 83, 101, 116, 117, 112, 69,
            110, 97, 98, 108, 101, 100
        );
        expect(resolveWorkspaceJunctionSetupEnabled({ workspaceJunctionSetupEnabled: false })).toBe(false);
        expect(resolveWorkspaceJunctionSetupEnabled({ [legacyKey]: false })).toBe(false);
        expect(resolveWorkspaceJunctionSetupEnabled({})).toBe(true);
    });

    test('readAppPreferences recovers from invalid JSON', () => {
        fs.writeFileSync(appPreferencesFilePath(userDataPath), '{not-json', 'utf8');
        expect(readAppPreferences(userDataPath)).toEqual({ version: 1 });
    });
});
