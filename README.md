# 🎵 AI Playlist Generator (Spotify & YouTube) 🤖

An intelligent, full-stack web application that creates customized music playlists on **Spotify** and **YouTube** based on natural language mood prompts, genres, artists, and era filters, powered by **Google Gemini AI**.

---

## ⚠️ Important Notice: Account Whitelisting Required to Save Playlists

> [!WARNING]
> **Due to Spotify and Google/YouTube API Developer Regulations, you will not be able to save playlists to your personal account unless your email is added to the developer dashboard.**
>
> Both Spotify and Google (YouTube Data API) operate under strict developer policies:
> - **Spotify Developer Mode**: Applications in development mode can only interact with Spotify accounts that are explicitly registered in the app's **User Management** whitelist.
> - **Google Cloud OAuth Testing Mode**: Applications with unverified OAuth consent screens can only authenticate and modify data for accounts listed as authorized **Test Users**.
>
> If your email is not registered, you will encounter permission errors or authentication blocks when attempting to save generated playlists to your library.
>
> ### ✉️ How to Request Access
> If you would like to test or use this application to save playlists directly to your account:
> 1. Send an email to **[liorc176@gmail.com](mailto:liorc176@gmail.com)**.
> 2. Include the subject: `Request Access - AI Playlist Generator`.
> 3. Provide the email address associated with your **Spotify** and/or **Google/YouTube** account.
> 4. Once added to the dashboard whitelist, you will be able to log in, generate, and save playlists seamlessly!

---

## ✨ Features

- **Dual-Platform Integration**: Seamlessly switch between **Spotify** and **YouTube** with dynamic, platform-matching themes and branding.
- **AI-Powered Track Curation**: Leverages Google's **Gemini AI** (`gemini-2.5-flash`) with structured JSON schema output to interpret moods, validate music terminology, and recommend curated tracklists.
- **Advanced Filtering Controls**:
  - **Mood / Activity**: Describe feelings, activities, or vibes in natural language (e.g., *"late night drive"*, *"morning gym session"*, *"focus coding"*).
  - **Genre Selection**: Target specific music genres (e.g., Rock, Hip-Hop, Synthwave, Indie).
  - **Preferred Artist**: Center recommendations around a favorite musician or band.
  - **Dual Year-Range Slider**: Filter tracks by release era (from 1950 to 2026).
  - **Track Count**: Select 10, 20, 30, 40, or 50 tracks per playlist.
- **Automated Platform Playlist Generation**:
  - Concurrently searches Spotify or YouTube for song matches.
  - Automatically creates a new public playlist in your account and inserts tracks.
- **Integrated Web Player**: Preview and listen to created playlists right away using embedded Spotify / YouTube players.
- **User Profile & Listening Analytics**:
  - Displays personalized statistics: total generated playlists, favorite mood, top genre, and most frequent artist.
  - Paginated gallery of all past generated playlists with embedded previews.
- **Full Playlist Management**:
  - **Rename**: Change playlist titles directly from the web app, syncing changes to Spotify / YouTube and the database.
  - **Delete**: Remove playlists from your database history or delete/unfollow directly on Spotify / YouTube.
- **Social Sharing**: Quick sharing buttons for WhatsApp, Facebook, and LinkedIn.
- **Production-Ready Backend**:
  - Built with Express 5, rate limiting (`express-rate-limit`), persistent MySQL/TiDB sessions (`express-mysql-session`), and centralized error handling.
  - Configured for serverless hosting on **Vercel**.

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | Vanilla JavaScript (ES6+), HTML5, CSS3 (Responsive, Dynamic Spotify & YouTube themes) |
| **Backend** | Node.js, Express.js (v5) |
| **Artificial Intelligence** | Google Gemini API (`@google/generative-ai`, `gemini-2.5-flash`) |
| **External APIs** | Spotify Web API (`axios`, OAuth 2.0 PKCE / Authorization Code), YouTube Data API v3 |
| **Database** | MySQL / TiDB Cloud (`mysql2`), `express-mysql-session` |
| **Security & Utilities** | `express-rate-limit`, `dotenv`, session cookies |
| **Deployment** | Vercel (`vercel.json`) |

---

## 📁 Project Structure

```text
spotifyAIPlaylistGenerator/
├── api/
│   └── server.js               # Server entry point (exports app for Vercel & local execution)
├── client/                     # Static frontend assets
│   ├── app.js                  # Landing page & authentication logic
│   ├── generate.js             # Playlist generator logic, filter modal & slider controls
│   ├── generatePlaylist.html   # Playlist generator interface
│   ├── index.html              # Landing page (Spotify / YouTube login)
│   ├── play.js                 # Embedded player & social share logic
│   ├── playMusic.html          # Embedded player page
│   ├── profile.js              # User statistics, playlist grid & management (rename/delete)
│   ├── profilePage.html        # Profile & analytics dashboard
│   └── style.css               # Global styles & platform theme overrides
├── src/                        # Backend architecture
│   ├── app.js                  # Express app setup, sessions, static files & route registration
│   ├── config/
│   │   ├── db.js               # MySQL / TiDB connection pool & session store
│   │   └── env.js              # Environment variable loader
│   ├── controllers/
│   │   ├── auth.controller.js  # OAuth login, callbacks, and authentication verification
│   │   ├── playlist.controller.js # AI generation & playlist saving endpoints
│   │   └── user.controller.js  # User stats, user playlists, rename & delete operations
│   ├── integrations/
│   │   ├── gemini.client.js    # Gemini AI integration with JSON schema validation
│   │   ├── musicProvider.factory.js # Factory pattern resolving Spotify or YouTube client
│   │   ├── spotify.client.js   # Spotify Web API client (search, create, add, rename, unfollow)
│   │   └── youtube.client.js   # YouTube Data API v3 client (search, create, insert, rename, delete)
│   ├── middlewares/
│   │   ├── errorHandler.js     # Centralized error handler
│   │   ├── rateLimiter.js      # Rate limiting middleware
│   │   └── requireAuth.js      # Route guard verifying user session
│   ├── repositories/
│   │   ├── playlist.repository.js # Database queries for playlist records & stats
│   │   └── user.repository.js     # Database queries for user upsert
│   ├── routes/
│   │   ├── auth.routes.js      # Dynamic OAuth authentication routes
│   │   ├── playlist.routes.js  # AI generation & save routes
│   │   └── user.routes.js      # Profile, statistics, and playlist CRUD routes
│   └── services/
│       ├── auth.service.js     # Token exchange & refresh logic
│       ├── playlist.service.js # Playlist generation & provider orchestration
│       └── user.service.js     # Business logic for user management
├── vercel.json                 # Vercel serverless routing configuration
├── package.json
└── README.md
```

---

## ⚙️ Environment Variables

Create a `.env` file in the root directory and define the following variables:

```env
# Server Configuration
PORT=3000
SESSION_SECRET=your_super_secret_session_key

# Spotify Developer API
SPOTIFY_CLIENT_ID=your_spotify_client_id
SPOTIFY_CLIENT_SECRET=your_spotify_client_secret
SPOTIFY_REDIRECT_URI=http://localhost:3000/callback

# Google / YouTube Data API v3
YOUTUBE_CLIENT_ID=your_google_oauth_client_id
YOUTUBE_CLIENT_SECRET=your_google_oauth_client_secret
YOUTUBE_REDIRECT_URI=http://localhost:3000/auth/youtube/callback

# Google Gemini AI
GEMINI_API_KEY=your_gemini_api_key

# MySQL / TiDB Database
DB_HOST=your_db_host
DB_USER=your_db_user
DB_PASSWORD=your_db_password
DB_NAME=your_db_name
DB_PORT=4000
```

---

## 🗄️ Database Setup

Run the following SQL queries in your MySQL / TiDB instance to set up the necessary tables:

```sql
-- Users table
CREATE TABLE IF NOT EXISTS users (
    user_id VARCHAR(255) PRIMARY KEY,
    display_name VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Generated Playlists table
CREATE TABLE IF NOT EXISTS generated_Playlists (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(255) NOT NULL,
    spotify_playlist_id VARCHAR(255) NOT NULL,
    playlist_name VARCHAR(255) NOT NULL,
    spotify_url TEXT,
    prompt_mood VARCHAR(255),
    prompt_genre VARCHAR(255),
    prompt_artist VARCHAR(255),
    song_count INT DEFAULT 20,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- Sessions table (handled automatically by express-mysql-session, or created manually)
CREATE TABLE IF NOT EXISTS sessions (
    session_id VARCHAR(128) COLLATE utf8mb4_bin NOT NULL,
    expires INT(11) UNSIGNED NOT NULL,
    data MEDIUMTEXT COLLATE utf8mb4_bin,
    PRIMARY KEY (session_id)
);
```

---

## 🚀 Getting Started

### 1. Prerequisites
- **Node.js** (v18 or higher recommended)
- **MySQL** or **TiDB Cloud** database instance
- Registered credentials for:
  - [Spotify Developer Dashboard](https://developer.spotify.com/dashboard)
  - [Google Cloud Console](https://console.cloud.google.com/) (YouTube Data API v3 enabled)
  - [Google AI Studio](https://aistudio.google.com/) (Gemini API key)

### 2. Installation
Clone the repository and install dependencies:

```bash
git clone https://github.com/your-username/spotifyAIPlaylistGenerator.git
cd spotifyAIPlaylistGenerator
npm install
```

### 3. Run Locally
Start the development server:

```bash
npm start
```

Open your browser and navigate to:
```text
http://localhost:3000
```

---

## 📖 How It Works

1. **Login & Authenticate**:
   - Select either **Login with Spotify** or **Login with YouTube**.
   - Authenticate via OAuth 2.0 to grant permission to create and manage playlists in your account.
2. **Configure Your Playlist**:
   - Enter your current mood, activity, or vibe.
   - *(Optional)* Click **➕ Add Filter** to select track count, genre, preferred artist, and release year range.
3. **AI Generation**:
   - Gemini AI validates your input and crafts a list of songs tailored to your parameters.
4. **Save to Library**:
   - Preview the tracklist and give your playlist a custom title.
   - Click **Save to Spotify** or **Save to YouTube** to automatically create the playlist and add all songs.
5. **Listen & Share**:
   - Play the playlist directly in the embedded player, open it on Spotify/YouTube, or share it on social media.
6. **Track Your Stats**:
   - Visit the **Profile** page to inspect listening trends, manage your saved playlists, or delete/rename them.

---

## 📬 Contact & Access Whitelist

To get your account added to the Spotify and YouTube developer whitelist, or for any questions and feedback, please reach out:

- **Developer**: Lior
- **Email**: [liorc176@gmail.com](mailto:liorc176@gmail.com)
- **Repository**: [spotifyAIPlaylistGenerator](https://github.com/your-username/spotifyAIPlaylistGenerator)

---

## 📄 License

This project is licensed under the [ISC License](LICENSE).
