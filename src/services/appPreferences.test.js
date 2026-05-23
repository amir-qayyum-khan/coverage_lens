const fs = require('fs');
const os = require('os');
const path = require('path');

const {
    DEFAULT_APP_PREFERENCES,
    readAppPreferences,
    writeAppPreferences,
    isExampleJunctionSetupEnabled,
    appPreferencesFilePath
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

    test('readAppPreferences returns defaults when file missing', () => {
        const prefs = readAppPreferences(userDataPath);
        expect(prefs).toEqual(DEFAULT_APP_PREFERENCES);
        expect(prefs.ExampleJunctionSetupEnabled).toBe(true);
    });

    test('writeAppPreferences merges and persists', () => {
        const written = writeAppPreferences(userDataPath, { ExampleJunctionSetupEnabled: true });
        expect(written.ExampleJunctionSetupEnabled).toBe(true);
        expect(written.version).toBe(1);

        const reread = readAppPreferences(userDataPath);
        expect(reread.ExampleJunctionSetupEnabled).toBe(true);

        const fp = appPreferencesFilePath(userDataPath);
        expect(fs.existsSync(fp)).toBe(true);
    });

    test('writeAppPreferences preserves other fields when merging', () => {
        writeAppPreferences(userDataPath, { ExampleJunctionSetupEnabled: true });
        const updated = writeAppPreferences(userDataPath, {});
        expect(updated.ExampleJunctionSetupEnabled).toBe(true);
    });

    test('readAppPreferences falls back on invalid JSON', () => {
        const fp = appPreferencesFilePath(userDataPath);
        fs.writeFileSync(fp, '{ not json', 'utf8');
        const prefs = readAppPreferences(userDataPath);
        expect(prefs.ExampleJunctionSetupEnabled).toBe(true);
    });

    test('readAppPreferences ignores non-boolean ExampleJunctionSetupEnabled', () => {
        const fp = appPreferencesFilePath(userDataPath);
        fs.writeFileSync(fp, JSON.stringify({ ExampleJunctionSetupEnabled: 'yes' }), 'utf8');
        const prefs = readAppPreferences(userDataPath);
        expect(prefs.ExampleJunctionSetupEnabled).toBe(true);
    });

    test('isExampleJunctionSetupEnabled reflects stored preference', () => {
        expect(isExampleJunctionSetupEnabled(userDataPath)).toBe(true);
        writeAppPreferences(userDataPath, { ExampleJunctionSetupEnabled: false });
        expect(isExampleJunctionSetupEnabled(userDataPath)).toBe(false);
    });
});
