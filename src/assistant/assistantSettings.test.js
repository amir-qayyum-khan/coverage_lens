const { askAdministrator } = require('./assistantSettings');
const { getAssistantAdminEmail } = require('./assistantSettingsMain');

describe('askAdministrator', () => {
    it('includes the configured admin email from main settings', () => {
        expect(getAssistantAdminEmail()).toBe('admin@example.com');
        expect(askAdministrator(getAssistantAdminEmail())).toBe('ask your administrator (admin@example.com)');
    });
    it('accepts another email and omits it when empty', () => {
        expect(askAdministrator('it@example.com')).toBe('ask your administrator (it@example.com)');
        expect(askAdministrator('')).toBe('ask your administrator');
    });
});