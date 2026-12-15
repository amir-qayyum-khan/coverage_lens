const { getAppsConfig } = require('../data/appsConfigLoader');
const { askAdministrator } = require('./assistantSettings');

/**
 * Administrator contact from apps.config.json (assistant.adminEmail).
 * Main process only.
 * @returns {string}
 */
function getAssistantAdminEmail() {
    return getAppsConfig().assistant.adminEmail || '';
}

module.exports = { askAdministrator, getAssistantAdminEmail };