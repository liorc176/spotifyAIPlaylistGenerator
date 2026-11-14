let countdownInterval; // save timer
let songsArr = [];
let currentProvider = 'spotify';

function applyPlatformUI(provider = 'spotify') {
    const isYouTube = provider === 'youtube';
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

function updateDualSlider() {
    const rangeStart = document.getElementById('rangeStart');
    const rangeEnd = document.getElementById('rangeEnd');
    const startDisplay = document.getElementById('startYearDisplay');
    const endDisplay = document.getElementById('endYearDisplay');
    const sliderFill = document.getElementById('sliderFill');

    let startVal = parseInt(rangeStart.value);
    let endVal = parseInt(rangeEnd.value);
    const minGap = 10; 

    if (endVal - startVal <= minGap) {
        if (event.target.id === 'rangeStart') {
            rangeStart.value = endVal - minGap;
            startVal = endVal - minGap;
        } else {
            rangeEnd.value = startVal + minGap;
            endVal = startVal + minGap;
        }
    }

    startDisplay.innerText = startVal;
    endDisplay.innerText = endVal;

    const min = parseInt(rangeStart.min);
    const max = parseInt(rangeStart.max);
    
    const startPercent = ((startVal - min) / (max - min)) * 100;
    const endPercent = ((endVal - min) / (max - min)) * 100;

    sliderFill.style.left = startPercent + "%";
    sliderFill.style.width = (endPercent - startPercent) + "%";
}

document.addEventListener('DOMContentLoaded', () => {
    if(document.getElementById('rangeStart')) {
        updateDualSlider();
    }
    ensureAuthenticated();
});

function openModal() {
    document.getElementById('filterModal').style.display = 'flex';
}

function closeModal() {
    document.getElementById('filterModal').style.display = 'none';
    const hasFilters = (document.getElementById('genreInput').value) || 
                       (document.getElementById('artistInput').value) || 
                       (document.getElementById('songCountInput').value != 20);
    
    const filterBtn = document.getElementById('filterBtn');
    const activeColor = currentProvider === 'youtube' ? '#FF0000' : '#1DB954';
    if(hasFilters) {
        filterBtn.innerText = "Filter Active ✅";
        filterBtn.style.border = `1px solid ${activeColor}`;
    } else {
        filterBtn.innerText = "➕ Add Filter";
        filterBtn.style.border = "none";
    }
}

function showAlert(message, onConfirm = null) {
    document.getElementById('customAlertText').innerText = message;
    document.getElementById('customAlertModal').style.display = 'flex';
    const btn = document.getElementById('customAlertBtn');
    
    btn.onclick = function() {
        closeCustomAlert(); 
        if (onConfirm) {
            onConfirm(); 
        }
    };
}

function closeCustomAlert() {
    document.getElementById('customAlertModal').style.display = 'none';
}

window.onclick = function(event) {
    const modal = document.getElementById('filterModal');
    if (event.target == modal) {
        closeModal();
    }
};

async function ensureAuthenticated() {
    try {
        const response = await fetch('/check-auth');
        const data = await response.json();
        
        if (!data.authenticated) {
            showAlert('Your session has expired. Please log in again.', () => {
                window.location.href = '/';
            });   
            return false;
        }

        currentProvider = data.provider || 'spotify';
        applyPlatformUI(currentProvider);

        const profileNameEl = document.getElementById('profileName');
        if (profileNameEl) profileNameEl.innerText = data.user;
        return true; 
    } catch (error) {
        console.error("Auth check failed:", error);
        return false;
    }
}

async function generatePlaylist() {
    const isAuthenticated = await ensureAuthenticated();
    if (!isAuthenticated) return; 

    const moodInput = document.getElementById('moodInput');
    const mood = moodInput.value;
    const generateBtn = document.getElementById('generateBtn');
    const resultsDiv = document.getElementById('results');
    const loader = document.getElementById('loader');
    const timerDisplay = document.getElementById('timerDisplay');
    const genre = document.getElementById('genreInput').value;
    const artist = document.getElementById('artistInput').value;
    const songCount = document.getElementById('songCountInput').value;
    const startYear = document.getElementById('rangeStart').value;
    const endYear = document.getElementById('rangeEnd').value;

    if (!mood){ 
        showAlert('Please enter mood');
        return;
    }

    loader.style.display = 'block';
    resultsDiv.innerHTML = '';
    timerDisplay.innerText = '';
    generateBtn.disabled = true; 

    try {
        const response = await fetch('/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                mood: mood,
                genre: genre,
                artist: artist,
                startYear: startYear, 
                endYear: endYear,
                songCount: songCount
            })
        });
        
        const data = await response.json();
        loader.style.display = 'none';

        if (response.status === 429) {
            const waitTime = data.errorType === 'SERVER_LIMIT' ? 600 : 60;
            timerDisplay.innerText = data.error; 
            startTimer(waitTime);
            return;
        }

        if (!response.ok || data.error) {
            throw new Error(data.error || 'Server error');
        }

        songsArr = data.songs;
        renderSongs(data.songs);
        generateBtn.disabled = false; 

    } catch (error) {
        console.error('Error:', error);
        loader.style.display = 'none';
        generateBtn.disabled = false; 
        showAlert(error.message);
    }
}

function renderSongs(songs) {
    const mood = document.getElementById('moodInput').value;
    const resultsDiv = document.getElementById('results');
    
    if (!songs || songs.length === 0) return;

    const ul = document.createElement('ul');
    songs.forEach(song => {
        const li = document.createElement('li');
        li.innerHTML = `<strong>${song.track}</strong> - ${song.artist}`;
        ul.appendChild(li);
    });
    resultsDiv.appendChild(ul);

    const nameLabel = document.createElement('label');
    nameLabel.innerText = "Playlist Name:";
    nameLabel.className = 'playlist-name-label';
    resultsDiv.appendChild(nameLabel);

    const nameInput = document.createElement('input');
    nameInput.type = "text";
    nameInput.id = "playlistNameInput";
    nameInput.value = `AI Mood: ${mood}`;
    nameInput.className = 'playlist-name-input';
    resultsDiv.appendChild(nameInput);

    const saveBtn = document.createElement('button');
    const platformUpper = currentProvider === 'youtube' ? 'YOUTUBE' : 'SPOTIFY';
    saveBtn.innerText = `SAVE TO ${platformUpper} 💾`;
    saveBtn.className = 'save-spotify-btn';
    if (currentProvider === 'youtube') {
        saveBtn.style.backgroundColor = '#FF0000';
    }
    saveBtn.onclick = saveToSpotify; 
    
    resultsDiv.appendChild(saveBtn);
}

async function saveToSpotify() {
    const isAuthenticated = await ensureAuthenticated();
    if (!isAuthenticated) return; 

    const mood = document.getElementById('moodInput').value;
    const saveBtn = document.querySelector('#results button'); 
    const playlistNameInput = document.getElementById('playlistNameInput');
    const playlistName = playlistNameInput ? playlistNameInput.value : `AI Mood: ${mood}`;
    
    const genre = document.getElementById('genreInput').value;
    const artist = document.getElementById('artistInput').value;
    const songCount = document.getElementById('songCountInput').value;
    const platformUpper = currentProvider === 'youtube' ? 'YOUTUBE' : 'SPOTIFY';
    
    if (!songsArr || songsArr.length === 0){  
        showAlert('Cannot find those songs');
        return;
    }

    saveBtn.disabled = true;
    saveBtn.innerText = 'Saving... ⏳';

    try {
        const response = await fetch('/save-playlist', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                songs: songsArr, 
                mood: mood, 
                playlistName: playlistName,
                genre: genre, 
                artist: artist,
                songCount: songCount
            })
        });

        const data = await response.json();

        if (data.success) {
            saveBtn.innerText = 'Saved successfully! ✅';
            const provider = data.provider || currentProvider;
            window.location.href = `/playMusic?id=${data.playlistId}&url=${encodeURIComponent(data.playlistUrl)}&provider=${encodeURIComponent(provider)}`;
        } else {
            showAlert('Error: ' + (data.error || 'Could not save your playlist'));
            saveBtn.innerText = `Save to ${platformUpper} 💾`;
            saveBtn.disabled = false;
        }

    } catch (error) {
        console.error('Save Error:', error);
        showAlert('Connection error');
        saveBtn.innerText = `Save to ${platformUpper} 💾`;
        saveBtn.disabled = false;
    }
}

function startTimer(duration) {
    const generateBtn = document.getElementById('generateBtn');
    const timerDisplay = document.getElementById('timerDisplay');
    
    let timer = duration;
    if (countdownInterval) clearInterval(countdownInterval);

    countdownInterval = setInterval(function () {
        const minutes = parseInt(timer / 60, 10);
        const seconds = parseInt(timer % 60, 10);

        const displayMin = minutes < 10 ? "0" + minutes : minutes;
        const displaySec = seconds < 10 ? "0" + seconds : seconds;

        timerDisplay.textContent = `Please wait: ${displayMin}:${displaySec}`;

        if (--timer < 0) {
            clearInterval(countdownInterval);
            timerDisplay.textContent = "";
            generateBtn.disabled = false;
        }
    }, 1000);
}
