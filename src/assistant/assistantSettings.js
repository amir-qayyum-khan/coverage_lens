/**
 * Renderer-safe assistant copy (no filesystem / config imports).
 * @param {string} [email]
 * @returns {string}
 */
function askAdministrator(email) {
    const resolved = typeof email === 'string' ? email.trim() : '';
    return resolved ? `ask your administrator (${resolved})` : 'ask your administrator';
}

module.exports = { askAdministrator };