const { getAppsConfig } = require('../data/appsConfigLoader');

/**
 * Administrator contact from apps.config.json (assistant.adminEmail).
 * @returns {string}
 */
function getAssistantAdminEmail() {
    return getAppsConfig().assistant.adminEmail || '';
}

/**
 * "ask your administrator (email)" fragment, or just "ask your administrator" when no email is set.
 * @param {string} [email]
 * @returns {string}
 */
function askAdministrator(email) {
    const resolved = email !== undefined ? email : getAssistantAdminEmail();
    return resolved ? `ask your administrator (${resolved})` : 'ask your administrator';
}

module.exports = { getAssistantAdminEmail, askAdministrator };
