const express = require('express');
const router = express.Router();
const { login, callback, checkAuth } = require('../controllers/auth.controller');

// Parameterized dynamic routes for any provider (e.g. /auth/spotify/login, /auth/youtube/login)
router.get('/auth/:provider/login', login);
router.get('/auth/:provider/callback', callback);

// Backwards-compatible routes for existing frontend buttons (defaults to spotify)
router.get('/login', login);
router.get('/callback', callback);
router.get('/check-auth', checkAuth);

module.exports = router;
