const playlistRepository = require('../repositories/playlist.repository');
const { getMusicProvider } = require('../integrations/musicProvider.factory');

async function getUserStats(userId) {
    return await playlistRepository.getUserStats(userId);
}

async function getUserPlaylists(userId, limit, offset) {
    return await playlistRepository.getPlaylistsByUserId(userId, limit, offset);
}

async function renamePlaylist({ providerName = 'spotify', dbId, userId, spotifyPlaylistId, newName, accessToken }) {
    if (!newName || !newName.trim()) {
        const err = new Error('Name cannot be empty');
        err.statusCode = 400;
        throw err;
    }

    const provider = getMusicProvider(providerName);
    await provider.renamePlaylist(spotifyPlaylistId, newName, accessToken);
    await playlistRepository.updatePlaylistName(dbId, userId, newName);

    return { success: true };
}

async function deletePlaylist({ providerName = 'spotify', dbId, userId, spotifyPlaylistId, deleteType, accessToken }) {
    if (deleteType === 'both') {
        const provider = getMusicProvider(providerName);
        await provider.deletePlaylist(spotifyPlaylistId, accessToken);
    }

    await playlistRepository.deletePlaylist(dbId, userId);

    return { success: true };
}

module.exports = {
    getUserStats,
    getUserPlaylists,
    renamePlaylist,
    deletePlaylist
};
