const spotifyClient = require('./spotify.client');
const youtubeClient = require('./youtube.client');

const providers = {
    spotify: spotifyClient,
    youtube: youtubeClient
};

// Required methods that every music provider MUST implement (our interface contract)
const REQUIRED_INTERFACE_METHODS = [
    'getAuthorizeUrl',
    'exchangeCodeForTokens',
    'refreshAccessToken',
    'getCurrentUserProfile',
    'searchTrackUri',
    'searchTracksConcurrently',
    'createPlaylist',
    'addTracksToPlaylist',
    'renamePlaylist',
    'deletePlaylist',
    'getEmbedUrl',
    'getWebUrl'
];

function validateProviderContract(provider, providerName) {
    for (const method of REQUIRED_INTERFACE_METHODS) {
        if (typeof provider[method] !== 'function') {
            throw new Error(`Provider '${providerName}' violates contract: missing method '${method}()'`);
        }
    }
}

function getMusicProvider(providerName = 'spotify') {
    const key = (providerName || 'spotify').toLowerCase();
    const provider = providers[key];

    if (!provider) {
        throw new Error(`Unsupported music provider: "${providerName}". Supported: ${Object.keys(providers).join(', ')}`);
    }

    // Enforce interface contract at runtime
    validateProviderContract(provider, key);

    return provider;
}

module.exports = {
    getMusicProvider,
    supportedProviders: Object.keys(providers)
};
