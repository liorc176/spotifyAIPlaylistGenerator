const path = require('path');
const express = require('express');
const session = require('express-session');
const { SESSION_SECRET } = require('./config/env');
const { sessionStore, testDbConnection } = require('./config/db');

// Route modules
const authRoutes = require('./routes/auth.routes');
const playlistRoutes = require('./routes/playlist.routes');
const userRoutes = require('./routes/user.routes');

// Error handling middleware
const errorHandler = require('./middlewares/errorHandler');

const app = express();

// Parse JSON request bodies
app.use(express.json());

// Session middleware with MySQL store
app.use(session({
    key: 'spotify_ai_session',
    secret: SESSION_SECRET,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: { 
        maxAge: 1000 * 60 * 60 * 24 // 24 hours
    }
}));

// Test database connection on startup
testDbConnection();

// Mount API & Auth Routes
app.use('/', authRoutes);
app.use('/', playlistRoutes);
app.use('/api/user', userRoutes);

// Serve static client files (CSS, client JS, images)
const clientPath = path.join(__dirname, '../client');
app.use(express.static(clientPath));

// Frontend page routes for local development & fallback
app.get('/generatePlaylist', (req, res) => {
    res.sendFile(path.join(clientPath, 'generatePlaylist.html'));
});

app.get('/playMusic', (req, res) => {
    res.sendFile(path.join(clientPath, 'playMusic.html'));
});

app.get('/profile', (req, res) => {
    res.sendFile(path.join(clientPath, 'profilePage.html'));
});

app.get('/', (req, res) => {
    res.sendFile(path.join(clientPath, 'index.html'));
});

// Centralized error handler
app.use(errorHandler);

module.exports = app;
