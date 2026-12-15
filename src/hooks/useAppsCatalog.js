import { useEffect, useState } from 'react';

const EMPTY = {
    loading: true,
    catalogGroups: [],
    catalogWarning: null,
    error: null,
    defaultBranchFallback: 'main',
    remoteCoverageBranchFallbacks: ['main', 'develop'],
    gitHostSettingsUrl: '',
    assistantAdminEmail: '',
    primaryApps: [],
    secondaryApps: [],
    primaryLabel: 'Applications',
    secondaryLabel: 'Libraries'
};

/**
 * Load the apps catalog from the main process (apps.config.json).
 * @returns {typeof EMPTY}
 */
export function useAppsCatalog() {
    const [state, setState] = useState(EMPTY);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const res = await window.electronAPI.getAppsCatalog();
                if (cancelled) return;
                const groups = res?.catalogGroups || [];
                setState({
                    loading: false,
                    catalogGroups: groups,
                    catalogWarning: res?.catalogWarning || res?.error || null,
                    error: res?.error || null,
                    defaultBranchFallback: res?.defaultBranchFallback || 'main',
                    remoteCoverageBranchFallbacks: res?.remoteCoverageBranchFallbacks || ['main', 'develop'],
                    gitHostSettingsUrl: res?.integrations?.gitHostSettingsUrl || '',
                    assistantAdminEmail: res?.assistant?.adminEmail || '',
                    primaryApps: groups[0]?.apps || [],
                    secondaryApps: groups[1]?.apps || [],
                    primaryLabel: groups[0]?.label || 'Applications',
                    secondaryLabel: groups[1]?.label || 'Libraries'
                });
            } catch (err) {
                if (cancelled) return;
                setState({
                    ...EMPTY,
                    loading: false,
                    error: err instanceof Error ? err.message : String(err),
                    catalogWarning: 'Could not load apps catalog from the main process.'
                });
            }
        })();
        return () => {
            cancelled = true;
        };
    }, []);

    return state;
}