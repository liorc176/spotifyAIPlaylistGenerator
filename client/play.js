const params = new URLSearchParams(window.location.search);
const playlistId = params.get('id');
const playlistUrl = params.get('url');
const provider = params.get('provider') || (playlistUrl && playlistUrl.includes('youtube') ? 'youtube' : 'spotify');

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

applyPlatformUI(provider);

async function loadProfileName() {
    try {
        const response = await fetch('/check-auth');
        const data = await response.json();
        
        if (data.authenticated) {
            document.getElementById('profileName').innerText = data.user;
            if (data.provider) {
                applyPlatformUI(data.provider);
            }
        }
    } catch (err) {
        console.error('Error fetching auth status:', err);
    }
}

loadProfileName();

if (playlistId) {
    const iframe = document.createElement('iframe');
    iframe.className = "spotify-player";
    iframe.allowFullscreen = "";
    iframe.allow = "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture";
    iframe.loading = "lazy";
    
    if (provider === 'youtube') {
        iframe.src = `https://www.youtube.com/embed/videoseries?list=${playlistId}`;
    } else {
        iframe.src = `https://open.spotify.com/embed/playlist/${playlistId}?utm_source=generator`;
    }
    
    document.getElementById('playerWrapper').appendChild(iframe);
}

const isValidUrl = playlistUrl && (
    playlistUrl.startsWith('https://open.spotify.com/') ||
    playlistUrl.startsWith('https://www.youtube.com/') ||
    playlistUrl.startsWith('https://music.youtube.com/')
);

if (isValidUrl) {
    const linkEl = document.getElementById('spotifyLink');
    linkEl.href = playlistUrl;
    linkEl.innerText = provider === 'youtube' ? 'Open in YouTube 🎧' : 'Open in Spotify Website 🎧';
    if (provider === 'youtube') {
        linkEl.style.backgroundColor = '#FF0000';
    } else {
        linkEl.style.backgroundColor = '#1DB954';
    }
    setupShareButtons(playlistUrl);
} else if (playlistUrl) {
    document.getElementById('spotifyLink').style.display = 'none';
    const shareContainer = document.querySelector('.share-container');
    if (shareContainer) {
        shareContainer.style.display = 'none';
    }           
    console.error('Blocked an invalid or untrusted playlist URL');
}

function setupShareButtons(playlistUrl) {
    const message = 'I created a new playlist using AI Playlist Generator. Come check it out:';
    const encodedMsg = encodeURIComponent(message + " " + playlistUrl);
    const encodedUrl = encodeURIComponent(playlistUrl);

    const whatsappBtn = document.getElementById('share-whatsapp');
    if (whatsappBtn) whatsappBtn.href = `https://wa.me/?text=${encodedMsg}`;

    const facebookBtn = document.getElementById('share-facebook');
    if (facebookBtn) facebookBtn.href = `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`;

    const linkedinBtn = document.getElementById('share-linkedin');
    if (linkedinBtn) linkedinBtn.href = `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`;
}
