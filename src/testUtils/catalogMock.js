const catalogFixture = require('../../test/fixtures/apps.config.json');

/**
 * Jest mock payload for window.electronAPI.getAppsCatalog().
 * @returns {object}
 */
function getMockAppsCatalogResponse() {
    return {
        catalogGroups: catalogFixture.catalogGroups,
        catalogWarning: null,
        error: null,
        defaultBranchFallback: catalogFixture.defaults.defaultBranchFallback,
        remoteCoverageBranchFallbacks: catalogFixture.defaults.remoteCoverageBranchFallbacks,
        integrations: catalogFixture.integrations,
        assistant: catalogFixture.assistant
    };
}

module.exports = { getMockAppsCatalogResponse, catalogFixture };