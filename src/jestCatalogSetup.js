const path = require('path');
const { loadAppsConfigFromDisk } = require('./data/appsConfigLoader');

process.env.APPS_CONFIG_PATH = path.join(__dirname, '..', 'test', 'fixtures', 'apps.fixture.json');
loadAppsConfigFromDisk();