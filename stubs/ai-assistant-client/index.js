/**
 * Stub for optional local AI assistant package (replace with real package when available).
 */
function createAssistant() {
    return {
        registerTool: () => {},
        start: async () => {},
        send: async () => 'Assistant stub: configure @ai-assistant/client for full functionality.',
        health: async () => ({ ok: false })
    };
}

module.exports = { createAssistant };