import '@testing-library/jest-dom';
import { getMockAppsCatalogResponse } from './testUtils/catalogMock';

beforeEach(() => {
    if (typeof window !== 'undefined') {
        window.electronAPI = window.electronAPI || {};
        if (!window.electronAPI.getAppsCatalog) {
            window.electronAPI.getAppsCatalog = jest.fn().mockResolvedValue(getMockAppsCatalogResponse());
        }
        if (!window.electronAPI.openExternal) {
            window.electronAPI.openExternal = jest.fn();
        }
        if (!window.electronAPI.fetchRemoteCoverage) {
            window.electronAPI.fetchRemoteCoverage = jest.fn().mockResolvedValue({ success: false });
        }
    }
});