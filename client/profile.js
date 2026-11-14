let currentOffset = 0;
const limit = 3; 

function applyPlatformUI(p = 'spotify') {
    const isYouTube = p === 'youtube';
    if (isYouTube) {
        document.body.classList.add('theme-youtube');
    } else {
        document.body.classList.remove('theme-youtube');
    }

    const platformBtn = document.getElementById('openPlatformBtn');
    if (platformBtn) {
        if (isYouTube) {
            platformBtn.style.backgroundColor = '#FF0000';
            platformBtn.style.color = '#FFFFFF';
            platformBtn.innerHTML = `
                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" style="vertical-align: middle; margin-right: 4px;">
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                </svg>
                Open YouTube
            `;
            platformBtn.onclick = () => window.open('https://www.youtube.com', '_blank');
        } else {
            platformBtn.style.backgroundColor = '#1DB954';
            platformBtn.style.color = 'black';
            platformBtn.innerHTML = `
                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" style="vertical-align: middle; margin-right: 4px;">
                    <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.6.18-1.2.72-1.38 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/>
                </svg>
                Open Spotify
            `;
            platformBtn.onclick = () => window.open('https://open.spotify.com', '_blank');
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    loadProfileName();
    loadStats();
    loadPlaylists();
});

async function loadProfileName() {
    try {
        const response = await fetch('/check-auth');
        const data = await response.json();
        
        if (data.authenticated) {
            document.getElementById('profileNameDisplay').innerText = `${data.user}'s`;
            if (data.provider) {
                applyPlatformUI(data.provider);
            }
        } else {
            window.location.href = '/login'; 
        }
    } catch (err) {
        console.error('Error fetching auth status:', err);
    }
}

async function loadStats() {
    try {
        const response = await fetch('/api/user/stats');
        const stats = await response.json();

        if (stats.error) return;

        document.getElementById('statTotal').innerText = stats.totalPlaylists;
        
        document.getElementById('statMood').innerText = stats.topMood;
        document.getElementById('statMoodCount').innerText = `${stats.topMoodCount} times`;

        document.getElementById('statGenre').innerText = stats.topGenre;
        document.getElementById('statGenreCount').innerText = `${stats.topGenreCount} times`;

        document.getElementById('statArtist').innerText = stats.topArtist;
        document.getElementById('statArtistCount').innerText = `${stats.topArtistCount} times`;

    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

async function loadPlaylists() {
    const loadMoreBtn = document.getElementById('loadMoreBtn');
    loadMoreBtn.innerText = 'Loading... ⏳';
    loadMoreBtn.disabled = true;

    try {
        const response = await fetch(`/api/user/playlists?limit=${limit}&offset=${currentOffset}`);
        const data = await response.json();

        if (data.error) throw new Error(data.error);

        const grid = document.getElementById('playlistsGrid');

        if (data.playlists.length === 0 && currentOffset === 0) {
            grid.innerHTML = '<p style="color: #b3b3b3; grid-column: 1 / -1;">You haven\'t created any playlists yet. Go generate some music!</p>';
            loadMoreBtn.style.display = 'none';
            return;
        }

        data.playlists.forEach(playlist => {
            const card = document.createElement('div');
            card.className = 'playlist-card';

            const iframe = document.createElement('iframe');
            iframe.className = 'compact-player';
            const isYouTube = playlist.spotify_url && (playlist.spotify_url.includes('youtube.com') || playlist.spotify_playlist_id?.startsWith('PL'));
            iframe.src = isYouTube
                ? `https://www.youtube.com/embed/videoseries?list=${playlist.spotify_playlist_id}`
                : `https://open.spotify.com/embed/playlist/${playlist.spotify_playlist_id}?utm_source=generator`;
            iframe.allow = "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture";
            iframe.loading = "lazy"; 

            const fullPlayerLink = document.createElement('a');
            fullPlayerLink.className = 'full-player-btn';
            fullPlayerLink.innerText = 'Open Full Player 🎧';
            fullPlayerLink.href = `/playMusic?id=${playlist.spotify_playlist_id}&url=${encodeURIComponent(playlist.spotify_url)}&provider=${isYouTube ? 'youtube' : 'spotify'}`;

            const actionsDiv = document.createElement('div');
            actionsDiv.className = 'playlist-actions';

            const editBtn = document.createElement('button');
            editBtn.className = 'action-btn edit-btn';
            editBtn.innerText = '✏️ Rename';
            editBtn.onclick = () => openRenameModal(playlist.id, playlist.spotify_playlist_id, playlist.playlist_name);

            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'action-btn delete-btn';
            deleteBtn.innerText = '🗑️ Delete';
            deleteBtn.onclick = () => openDeleteModal(playlist.id, playlist.spotify_playlist_id);

            actionsDiv.appendChild(editBtn);
            actionsDiv.appendChild(deleteBtn);

            card.appendChild(iframe);
            card.appendChild(fullPlayerLink);
            card.appendChild(actionsDiv);
            grid.appendChild(card);
        });

        currentOffset += data.playlists.length;

        if (data.hasMore) {
            loadMoreBtn.style.display = 'inline-block';
            loadMoreBtn.innerText = 'Load More 👇';
            loadMoreBtn.disabled = false;
        } else {
            loadMoreBtn.style.display = 'none'; 
        }

    } catch (error) {
        console.error('Error loading playlists:', error);
        loadMoreBtn.innerText = 'Error loading. Try again.';
        loadMoreBtn.disabled = false;
    }
}

function openRenameModal(dbId, spotifyId, currentName) {
    document.getElementById('editDbId').value = dbId;
    document.getElementById('editPlaylistId').value = spotifyId;
    document.getElementById('newPlaylistName').value = currentName; 
    document.getElementById('renameModal').style.display = 'flex';
}

function closeRenameModal() {
    document.getElementById('renameModal').style.display = 'none';
}

async function submitRename() {
    const dbId = document.getElementById('editDbId').value;
    const spotifyId = document.getElementById('editPlaylistId').value;
    const newName = document.getElementById('newPlaylistName').value;

    if (!newName.trim()) return alert("Name cannot be empty");

    try {
        const res = await fetch(`/api/user/playlist/${dbId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ spotifyPlaylistId: spotifyId, newName: newName })
        });
        const data = await res.json();
        
        if (data.success) {
            closeRenameModal();
            location.reload(); 
        } else {
            alert(data.error || "Failed to rename");
        }
    } catch (err) {
        console.error(err);
        alert("Connection error");
    }
}

function openDeleteModal(dbId, spotifyId) {
    document.getElementById('deleteDbId').value = dbId;
    document.getElementById('deletePlaylistId').value = spotifyId;
    document.getElementById('deleteModal').style.display = 'flex';
}

function closeDeleteModal() {
    document.getElementById('deleteModal').style.display = 'none';
}

async function submitDelete(deleteType) {
    const dbId = document.getElementById('deleteDbId').value;
    const spotifyId = document.getElementById('deletePlaylistId').value;

    try {
        const res = await fetch(`/api/user/playlist/${dbId}`, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ spotifyPlaylistId: spotifyId, deleteType: deleteType })
        });
        const data = await res.json();
        
        if (data.success) {
            closeDeleteModal();
            location.reload(); 
        } else {
            alert(data.error || "Failed to delete");
        }
    } catch (err) {
        console.error(err);
        alert("Connection error");
    }
}
