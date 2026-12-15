import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import SuperDashboard from './SuperDashboard';
import { getPrimaryApps, getSecondaryApps } from '../data/appsCatalog';
import { resolveRemoteCoverageBranches } from '../utils/catalogUtils';
import { getMockAppsCatalogResponse } from '../testUtils/catalogMock';

/** Minimal remote payload Super Dashboard treats as a loaded row. */
function coverageResult(tests, branch = 'main') {
    return {
        success: true,
        branch,
        data: {
            generatedAt: '2026-09-11T00:00:00.000Z',
            coverage: {
                lines: { pct: 80, covered: 8, total: 10 },
                statements: { pct: 80, covered: 8, total: 10 },
                branches: { pct: 50, covered: 5, total: 10 }
            },
            tests
        }
    };
}

describe('SuperDashboard', () => {
    const mockFetchRemoteCoverage = jest.fn().mockResolvedValue({ success: false });
    const primaryApps = getPrimaryApps();
    const secondaryApps = getSecondaryApps();
    const launchpad = primaryApps.find((a) => a.name === 'ExampleLaunchpad');
    const youTravel = primaryApps.find((a) => a.name === 'ExampleTravel');
    const youOperate = primaryApps.find((a) => a.name === 'ExampleOperate');
    const core = secondaryApps.find((a) => a.name === 'ExampleCore');

    beforeEach(() => {
        mockFetchRemoteCoverage.mockReset();
        mockFetchRemoteCoverage.mockResolvedValue({ success: false });
        window.electronAPI = {
            fetchRemoteCoverage: mockFetchRemoteCoverage,
            getAppsCatalog: jest.fn().mockResolvedValue(getMockAppsCatalogResponse()),
            openExternal: jest.fn()
        };
    });

    test('does not render junction setup toggle', async () => {
        render(<SuperDashboard knownClonePaths={[]} />);
        expect(await screen.findByRole('button', { name: /refresh/i })).toBeInTheDocument();
        expect(screen.queryByRole('checkbox', { name: /junction/i })).not.toBeInTheDocument();
        expect(screen.queryByText(/junction links/i)).not.toBeInTheDocument();
    });

    test('renders refresh button', async () => {
        render(<SuperDashboard knownClonePaths={[]} />);
        expect(await screen.findByRole('button', { name: /refresh/i })).toBeInTheDocument();
    });

    test('fetches remote coverage using each app catalog defaultBranch order', async () => {
        render(<SuperDashboard knownClonePaths={[]} />);

        await waitFor(() => {
            expect(mockFetchRemoteCoverage.mock.calls.length).toBe(primaryApps.length + secondaryApps.length);
        });

        const byUrl = Object.fromEntries(
            mockFetchRemoteCoverage.mock.calls.map(([url, , branches]) => [url, branches])
        );

        expect(byUrl[youTravel.url]).toEqual(resolveRemoteCoverageBranches(youTravel, 'main', ['main', 'develop']));
        expect(byUrl[youTravel.url][0]).toBe('develop');
        expect(byUrl[launchpad.url]).toEqual(['main', 'develop']);
        expect(byUrl[core.url][0]).toBe('main');
    });

    test('shows unit-test passed/failed/total for loaded apps and omits no-data from totals', async () => {
        mockFetchRemoteCoverage.mockImplementation((url) => {
            if (url === launchpad.url) {
                return Promise.resolve(
                    coverageResult({ passedTests: 10, failedTests: 2, totalTests: 12 })
                );
            }
            if (url === youTravel.url) {
                return Promise.resolve(
                    coverageResult({ passedTests: 5, failedTests: 0, totalTests: 5 }, 'develop')
                );
            }
            if (url === youOperate.url) {
                return Promise.resolve({ success: false });
            }
            if (url === core.url) {
                return Promise.resolve(
                    coverageResult({ passedTests: 1, failedTests: 1, totalTests: 2 })
                );
            }
            return Promise.resolve({ success: false });
        });

        render(<SuperDashboard knownClonePaths={[]} />);

        await waitFor(() => {
            expect(screen.getAllByText(/10.*passed/i).length).toBeGreaterThan(0);
        });

        expect(screen.getAllByText(/10/).length).toBeGreaterThan(0);
        expect(screen.getAllByText(/5/).length).toBeGreaterThan(0);
    });
});