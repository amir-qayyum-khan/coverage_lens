/** Catalog apps shown on Dashboard and Super Dashboard */

const YOU_APPS = [
    { name: 'LaunchpadUI', url: 'https://git.example.com/Example/ExampleDRTPortalsLaunchpadUI.git' },
    { name: 'YouTravelUI', url: 'https://git.example.com/Example/ExampleDRTYouTravelUI.git' },
    { name: 'YouOperateUI', url: 'https://git.example.com/Example/ExampleDRTYouOperateUI.git' },
    { name: 'YouBookUI', url: 'https://git.example.com/Example/ExampleDRTYouBookUI.git' },
    { name: 'YouDriveUI', url: 'https://git.example.com/Example/ExampleDRTYouDriveUI.git' },
    { name: 'YouDriveAdminUI', url: 'https://git.example.com/Example/ExampleDRTYouDriveAdminUI.git' },
    { name: 'YouCertUI', url: 'https://git.example.com/Example/ExampleDRTYouCertUI.git' }
];

const WE_APPS = [
    { name: 'CoreUI', url: 'https://git.example.com/Example/ExampleDRTCoreUI.git' },
    { name: 'WeCertNEMT-UI', url: 'https://git.example.com/Example/ExampleDRTWeCertNEMT-UI.git' },
    { name: 'WeTrackUI', url: 'https://git.example.com/Example/ExampleDRTWeTrackUI.git' },
    { name: 'CertUI', url: 'https://git.example.com/Example/ExampleDRTCertUI.git' },
    { name: 'CommonUI', url: 'https://git.example.com/Example/ExampleDRTCommonUI.git' },
    { name: 'TravelmateWeUI', url: 'https://git.example.com/Example/ExampleDRTTravelmateWeUI.git' },
    { name: 'BatchSchedulingAgentUI', url: 'https://git.example.com/Example/ExampleDRTBatchSchedulingAgentUI.git' },
    { name: 'FrameworkUI', url: 'https://git.example.com/Example/ExampleFrameworkUI.git' }
];

/**
 * Folder name produced by git clone (basename of repo URL without .git)
 * @param {string} repoUrl
 * @returns {string}
 */
function repoFolderKeyFromUrl(repoUrl) {
    const trimmed = String(repoUrl || '').replace(/\.git$/i, '').replace(/\/$/, '');
    const parts = trimmed.split('/').filter(Boolean);
    return parts.length ? parts[parts.length - 1] : '';
}

module.exports = {
    YOU_APPS,
    WE_APPS,
    repoFolderKeyFromUrl
};
