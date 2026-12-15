const { askAdministrator } = require('./assistantSettings');

/**
 * Names derived from the git repo basename (lowercase, optional UI suffix trimmed).
 * @param {string} [url]
 * @returns {string[]}
 */
function repoAliases(url) {
    const repo = String(url || '').split('/').pop().replace(/\.git$/i, '');
    if (!repo) return [];
    const out = new Set();
    const add = (v) => {
        const lower = v.toLowerCase();
        out.add(lower);
        if (lower.endsWith('ui') && lower.length > 4) out.add(lower.slice(0, -2));
    };
    add(repo);
    return [...out];
}

/**
 * Lowercase name and aliases an app can be referred to by.
 * @param {string} name
 * @param {string} [url] - git repo URL; its repo name is also accepted
 * @returns {string[]}
 */
function appAliases(name, url) {
    return [...new Set([name.toLowerCase(), ...repoAliases(url)])];
}

/**
 * Build the host config sent to the assistant server (YAML key spelling).
 * @param {{ youApps: Array<{ name: string, url?: string }>, weApps: Array<{ name: string, url?: string }>, adminEmail?: string }} apps
 * @returns {object}
 */
function buildHostConfig({ youApps, weApps, adminEmail = '' }) {
    const app = {};
    for (const a of [...youApps, ...weApps]) {
        app[a.name] = appAliases(a.name, a.url);
    }
    return {
        assistant: {
            name: 'Code Coverage Lens Assistant',
            scope_message:
                `I can run unit tests and answer coverage questions for apps in your catalog and for test runs you have open. For complex questions, please ${askAdministrator(adminEmail)}.`
        },
        entities: {
            app,
            group: {
                primary: ['primary apps', 'primary group', 'applications'],
                secondary: ['secondary apps', 'secondary group', 'libraries']
            }
        },
        tools: [
            {
                name: 'run_unit_tests',
                description:
                    'Run or execute the Jest unit tests and coverage for one app now (clones the repo in a new window), optionally on a given git branch',
                params: {
                    app: { entity: 'app', required: true },
                    branch: { type: 'string', required: false }
                },
                confirm: 'folder',
                answer_template:
                    'Opened a window for {app} on branch {branch}: it clones the repo and runs the unit tests with coverage. Progress and results are shown there.'
            },
            {
                name: 'get_coverage',
                description:
                    'Look up the stored coverage numbers (lines, statements, branches) of ONE app from the Super Dashboard, without running tests',
                params: {
                    app: { entity: 'app', required: true },
                    metric: { enum: ['lines', 'statements', 'branches', 'all'], default: 'all' }
                },
                answer_template: '{app}: {covered} / {total} {metric} covered ({pct}%)'
            },
            {
                name: 'get_group_coverage',
                description:
                    'Coverage numbers summed over a group of apps (primary, secondary) or all apps, from the Super Dashboard data',
                params: {
                    group: { entity: 'group', required: false },
                    metric: { enum: ['lines', 'statements', 'branches', 'all'], default: 'all' }
                },
                answer_template: '{group}: {covered} / {total} {metric} covered ({pct}%) across {appsCounted} apps'
            },
            {
                name: 'get_test_totals',
                description:
                    'Number of unit tests (passed, failed, total) from the Super Dashboard data for ONE named app, or for a group of apps, or all apps',
                params: {
                    app: { entity: 'app', required: false },
                    group: { entity: 'group', required: false }
                }
            },
            {
                name: 'get_run_summary',
                description:
                    'Status and coverage of a test run that is ALREADY open in a window; does not run tests',
                params: { app: { entity: 'app', required: false } },
                answer_template:
                    '{app} ({branch}): {passed} passed, {failed} failed of {total} tests. Run coverage: lines {lines}%, statements {statements}%, branches {branches}%, functions {functions}%.'
            },
            {
                name: 'get_run_failures',
                description: 'Which tests are failing in an already-open test run',
                params: { app: { entity: 'app', required: false } },
                answer_template: '{app}: {summary}'
            },
            {
                name: 'get_run_path_coverage',
                description: 'Total coverage for files matching a path term in an open test run',
                params: {
                    path: { type: 'string', required: true },
                    app: { entity: 'app', required: false }
                },
                answer_template:
                    '{app} run, files matching "{path}": {covered} / {total} {metric} covered ({pct}%) across {fileCount} files'
            },
            {
                name: 'get_run_gaps',
                description: 'Coverage gaps in an open test run, optionally filtered by path',
                params: {
                    path: { type: 'string', required: false },
                    app: { entity: 'app', required: false }
                },
                answer_template: '{app} run{scope}: {summary}'
            }
        ]
    };
}

module.exports = { buildHostConfig, appAliases };