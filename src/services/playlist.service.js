const geminiClient = require('../integrations/gemini.client');
const { getMusicProvider } = require('../integrations/musicProvider.factory');
const playlistRepository = require('../repositories/playlist.repository');

async function generatePlaylistContent(params) {
    return await geminiClient.generatePlaylistContent(params);
}

async function savePlaylistToProvider({ providerName = 'spotify', userId, accessToken, songs, mood, playlistName, genre, artist, songCount }) {
    if (!songs || !Array.isArray(songs) || songs.length === 0) {
        const err = new Error('Invalid songs data');
        err.statusCode = 400;
        throw err;
    }

    // 1. Resolve the active music provider via Factory
    const provider = getMusicProvider(providerName);

    // 2. Search tracks concurrently using provider's API
    const trackIds = await provider.searchTracksConcurrently(songs, accessToken);

    if (trackIds.length === 0) {
        const err = new Error(`No songs were found on ${provider.name}`);
        err.statusCode = 404;
        throw err;
    }

    // 3. Create playlist on provider
    const finalName = playlistName || `AI Mood: ${mood}`;
    const newPlaylist = await provider.createPlaylist(
        finalName,
        "Created by AI playlist generator 🤖",
        accessToken
    );

    const playlistId = newPlaylist.id;
    const playlistUrl = newPlaylist.url;

    // 4. Add tracks to playlist
    await provider.addTracksToPlaylist(playlistId, trackIds, accessToken);

    // 5. Save to database
    try {
        await playlistRepository.savePlaylistRecord({
            userId,
            playlistId,
            playlistName: finalName,
            playlistUrl,
            mood,
            genre,
            artist,
            songCount: songCount || songs.length
        });
        console.log(`Playlist stats saved to DB for user ID: ${userId} (Provider: ${provider.name})`);
    } catch (dbErr) {
        console.error('Error saving playlist record to DB:', dbErr.message);
    }

    return {
        playlistId,
        playlistUrl,
        provider: provider.name
    };
}

module.exports = {
    generatePlaylistContent,
    savePlaylistToProvider,
    savePlaylistToSpotify: savePlaylistToProvider // Backwards compatibility alias
};
