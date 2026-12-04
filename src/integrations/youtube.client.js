const axios = require('axios');
const { YOUTUBE } = require('../config/env');

const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_USERINFO_URL = 'https://www.googleapis.com/oauth2/v2/userinfo';
const YOUTUBE_API_BASE_URL = 'https://www.googleapis.com/youtube/v3';

function getAuthorizeUrl(state) {
    const params = new URLSearchParams({
        response_type: 'code',
        client_id: YOUTUBE.CLIENT_ID,
        redirect_uri: YOUTUBE.REDIRECT_URI,
        scope: YOUTUBE.SCOPE,
        state: state,
        access_type: 'offline', // Essential for getting a refresh_token from Google
        prompt: 'consent',      // Forces Google to send refresh_token on every login
        include_granted_scopes: 'true'
    });
    return `${GOOGLE_AUTH_URL}?${params.toString()}`;
}

async function exchangeCodeForTokens(code) {
    const params = new URLSearchParams({
        code: code,
        client_id: YOUTUBE.CLIENT_ID,
        client_secret: YOUTUBE.CLIENT_SECRET,
        redirect_uri: YOUTUBE.REDIRECT_URI,
        grant_type: 'authorization_code'
    });

    const response = await axios.post(GOOGLE_TOKEN_URL, params.toString(), {
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded'
        }
    });

    console.log('🔑 Google granted scopes:', response.data.scope);
    if (response.data.scope && !response.data.scope.includes('youtube')) {
        console.warn('⚠️ WARNING: User did not check the YouTube permission box on Google Consent Screen!');
    }

    return {
        access_token: response.data.access_token,
        refresh_token: response.data.refresh_token,
        expires_in: response.data.expires_in,
        scope: response.data.scope
    };
}

async function refreshAccessToken(refreshToken) {
    const params = new URLSearchParams({
        client_id: YOUTUBE.CLIENT_ID,
        client_secret: YOUTUBE.CLIENT_SECRET,
        refresh_token: refreshToken,
        grant_type: 'refresh_token'
    });

    const response = await axios.post(GOOGLE_TOKEN_URL, params.toString(), {
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded'
        }
    });

    return {
        access_token: response.data.access_token,
        refresh_token: response.data.refresh_token || refreshToken,
        expires_in: response.data.expires_in
    };
}

async function getCurrentUserProfile(accessToken) {
    const response = await axios.get(GOOGLE_USERINFO_URL, {
        headers: { 'Authorization': `Bearer ${accessToken}` }
    });
    return {
        id: response.data.id,
        display_name: response.data.name || response.data.email || 'YouTube User'
    };
}

async function searchTrackUri(track, artist, accessToken) {
    try {
        const query = `${track} ${artist} audio`;
        const response = await axios.get(`${YOUTUBE_API_BASE_URL}/search`, {
            headers: { 'Authorization': `Bearer ${accessToken}` },
            params: {
                part: 'snippet',
                q: query,
                type: 'video',
                maxResults: 1
            }
        });

        const items = response.data?.items;
        if (items && items.length > 0 && items[0].id?.videoId) {
            return items[0].id.videoId;
        }
        return null;
    } catch (error) {
        console.error(`Failed YouTube search for track "${track}":`, error.response?.data?.error?.message || error.message);
        return null;
    }
}

async function searchTracksConcurrently(songs, accessToken) {
    const searchPromises = songs.map(song => 
        searchTrackUri(song.track, song.artist, accessToken)
    );
    const results = await Promise.all(searchPromises);
    return results.filter(id => Boolean(id));
}

async function createPlaylist(name, description, accessToken) {
    const response = await axios.post(
        `${YOUTUBE_API_BASE_URL}/playlists?part=snippet,status`,
        {
            snippet: {
                title: name,
                description: description || "Created by AI playlist generator 🤖"
            },
            status: {
                privacyStatus: "public"
            }
        },
        {
            headers: { 'Authorization': `Bearer ${accessToken}` }
        }
    );

    const playlistId = response.data.id;
    return {
        id: playlistId,
        url: `https://www.youtube.com/playlist?list=${playlistId}`
    };
}

async function addTracksToPlaylist(playlistId, videoIds, accessToken) {
    const results = [];
    console.log(`Adding ${videoIds.length} tracks to YouTube playlist ${playlistId}...`);

    // Insert videos sequentially to avoid YouTube 409 Conflict / playlist lock errors
    for (const videoId of videoIds) {
        try {
            const response = await axios.post(
                `${YOUTUBE_API_BASE_URL}/playlistItems?part=snippet`,
                {
                    snippet: {
                        playlistId: playlistId,
                        resourceId: {
                            kind: 'youtube#video',
                            videoId: videoId
                        }
                    }
                },
                {
                    headers: { 'Authorization': `Bearer ${accessToken}` }
                }
            );
            results.push(response.data);
        } catch (err) {
            console.error(`Failed to add video ${videoId} to YouTube playlist ${playlistId}:`, err.response?.data?.error?.message || err.message);
        }
    }

    console.log(`Successfully added ${results.length}/${videoIds.length} tracks to YouTube playlist ${playlistId}.`);
    return results;
}

async function renamePlaylist(youtubePlaylistId, newName, accessToken) {
    const response = await axios.put(
        `${YOUTUBE_API_BASE_URL}/playlists?part=snippet`,
        {
            id: youtubePlaylistId,
            snippet: {
                title: newName
            }
        },
        {
            headers: { 'Authorization': `Bearer ${accessToken}` }
        }
    );
    return response.data;
}

async function deletePlaylist(youtubePlaylistId, accessToken) {
    const response = await axios.delete(
        `${YOUTUBE_API_BASE_URL}/playlists`,
        {
            headers: { 'Authorization': `Bearer ${accessToken}` },
            params: { id: youtubePlaylistId }
        }
    );
    return response.data;
}

function getEmbedUrl(playlistId) {
    return `https://www.youtube.com/embed/videoseries?list=${playlistId}`;
}

function getWebUrl(playlistId) {
    return `https://www.youtube.com/playlist?list=${playlistId}`;
}

module.exports = {
    name: 'youtube',
    getAuthorizeUrl,
    exchangeCodeForTokens,
    refreshAccessToken,
    getCurrentUserProfile,
    searchTrackUri,
    searchTracksConcurrently,
    createPlaylist,
    addTracksToPlaylist,
    renamePlaylist,
    deletePlaylist,
    getEmbedUrl,
    getWebUrl
};
