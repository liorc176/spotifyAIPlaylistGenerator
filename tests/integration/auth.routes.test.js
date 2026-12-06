// SCOPE: Module Mocks for Express Integration
// Mock the DB config before importing src/app.js so express-session uses its default
// in-memory store and no real MySQL connection or background cleanup interval is created.
jest.mock('../../src/config/db', () => ({
    dbPool: { query: jest.fn() },
    sessionStore: undefined,
    testDbConnection: jest.fn()
}));

// Mock external music provider factory and user repository so HTTP requests test the real
// Express router -> session middleware -> auth.controller -> auth.service flow without hitting Spotify/YouTube/MySQL.
jest.mock('../../src/integrations/musicProvider.factory', () => ({
    getMusicProvider: jest.fn()
}));

jest.mock('../../src/repositories/user.repository', () => ({
    upsertUser: jest.fn()
}));

const request = require('supertest');
const app = require('../../src/app');
const { getMusicProvider } = require('../../src/integrations/musicProvider.factory');
const userRepository = require('../../src/repositories/user.repository');

// SCOPE: Top-level integration test suite for auth.routes.js + auth.controller.js + auth.service.js
describe('Auth Routes (Integration)', () => {
    let mockProvider;

    // SCOPE: Per-test setup
    // Creates a fresh mock provider before each HTTP test.
    beforeEach(() => {
        mockProvider = {
            getAuthorizeUrl: jest.fn((state) => `https://provider.example/auth?state=${state}`),
            exchangeCodeForTokens: jest.fn(),
            getCurrentUserProfile: jest.fn(),
            refreshAccessToken: jest.fn()
        };
        getMusicProvider.mockReturnValue(mockProvider);
        userRepository.upsertUser.mockResolvedValue({ affectedRows: 1 });
    });

    // SCOPE: GET /login and GET /auth/:provider/login integration tests
    describe('GET /login & GET /auth/:provider/login', () => {
        // Test 1: Verifies legacy /login defaults to spotify, sets a session cookie, and redirects (302)
        it('redirects /login to default spotify authorize URL and sets session cookie', async () => {
            const res = await request(app).get('/login');

            expect(res.status).toBe(302);
            expect(getMusicProvider).toHaveBeenCalledWith('spotify');
            expect(res.headers.location).toMatch(/^https:\/\/provider\.example\/auth\?state=[a-f0-9]{16}$/);
            expect(res.headers['set-cookie']).toBeDefined();
        });

        // Test 2: Verifies dynamic /auth/:provider/login passes the URL provider parameter through to the factory
        it('redirects /auth/youtube/login using youtube provider', async () => {
            const res = await request(app).get('/auth/youtube/login');

            expect(res.status).toBe(302);
            expect(getMusicProvider).toHaveBeenCalledWith('youtube');
            expect(res.headers.location).toMatch(/^https:\/\/provider\.example\/auth\?state=[a-f0-9]{16}$/);
        });
    });

    // SCOPE: GET /check-auth (unauthenticated) integration test
    describe('GET /check-auth', () => {
        // Test 3: Verifies a fresh request without a logged-in session returns authenticated: false
        it('returns { authenticated: false } when no session exists', async () => {
            const res = await request(app).get('/check-auth');

            expect(res.status).toBe(200);
            expect(res.body).toEqual({ authenticated: false });
        });
    });

    // SCOPE: Full OAuth login -> callback -> check-auth session flow tests
    describe('OAuth Login -> Callback -> Check-Auth Flow', () => {
        // Test 4: Uses a Supertest agent (persists cookies) to test login, callback with valid state, and authenticated /check-auth
        it('completes OAuth flow and persists authenticated session across requests', async () => {
            const agent = request.agent(app);

            mockProvider.exchangeCodeForTokens.mockResolvedValue({
                access_token: 'access-abc',
                refresh_token: 'refresh-xyz',
                expires_in: 3600
            });
            mockProvider.getCurrentUserProfile.mockResolvedValue({
                id: 'yt-user-1',
                display_name: 'Lior'
            });

            // Step A: Hit login to generate session state and cookie
            const loginRes = await agent.get('/auth/youtube/login');
            const redirectUrl = new URL(loginRes.headers.location);
            const state = redirectUrl.searchParams.get('state');

            // Step B: Hit callback using the same agent cookie and matching state
            const callbackRes = await agent
                .get('/auth/youtube/callback')
                .query({ code: 'valid-code', state });

            expect(callbackRes.status).toBe(302);
            expect(callbackRes.headers.location).toBe('/');
            expect(userRepository.upsertUser).toHaveBeenCalledWith('yt-user-1', 'Lior');

            // Step C: Verify /check-auth recognizes the logged-in user from the persisted session
            const authRes = await agent.get('/check-auth');
            expect(authRes.status).toBe(200);
            expect(authRes.body).toEqual({
                authenticated: true,
                user: 'Lior',
                provider: 'youtube'
            });
        });

        // Test 5: Verifies callback rejects a mismatched state and redirects to /#error=state_mismatch
        it('redirects with error=state_mismatch when callback state does not match session', async () => {
            const agent = request.agent(app);
            await agent.get('/login');

            const callbackRes = await agent
                .get('/callback')
                .query({ code: 'some-code', state: 'tampered-state' });

            expect(callbackRes.status).toBe(302);
            expect(callbackRes.headers.location).toBe('/#error=state_mismatch');
        });

        // Test 6: Verifies token exchange errors redirect to /#error=invalid_token
        it('redirects with error=invalid_token when token exchange fails', async () => {
            const agent = request.agent(app);
            mockProvider.exchangeCodeForTokens.mockRejectedValue(new Error('OAuth failure'));

            const loginRes = await agent.get('/login');
            const state = new URL(loginRes.headers.location).searchParams.get('state');

            const callbackRes = await agent
                .get('/callback')
                .query({ code: 'expired-code', state });

            expect(callbackRes.status).toBe(302);
            expect(callbackRes.headers.location).toBe('/#error=invalid_token');
        });
    });
});
