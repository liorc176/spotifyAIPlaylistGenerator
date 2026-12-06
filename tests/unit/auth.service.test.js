// SCOPE: Module Mocks
// Replace external dependencies (music provider factory and DB user repository)
// with Jest mock functions so auth.service runs completely isolated without network or MySQL.
jest.mock('../../src/integrations/musicProvider.factory', () => ({
    getMusicProvider: jest.fn()
}));

jest.mock('../../src/repositories/user.repository', () => ({
    upsertUser: jest.fn()
}));

const authService = require('../../src/services/auth.service');
const { getMusicProvider } = require('../../src/integrations/musicProvider.factory');
const userRepository = require('../../src/repositories/user.repository');

// SCOPE: Top-level test suite for auth.service.js
describe('Auth Service (Unit)', () => {
    let mockProvider;

    // SCOPE: Per-test setup
    // Runs before every `it(...)` block to reset mock provider methods to fresh defaults.
    beforeEach(() => {
        mockProvider = {
            getAuthorizeUrl: jest.fn(),
            exchangeCodeForTokens: jest.fn(),
            getCurrentUserProfile: jest.fn(),
            refreshAccessToken: jest.fn()
        };
        getMusicProvider.mockReturnValue(mockProvider);
        userRepository.upsertUser.mockResolvedValue({ affectedRows: 1 });
    });

    // SCOPE: generateRandomString() tests
    describe('generateRandomString', () => {
        // Test 1: Verifies default and custom output lengths for OAuth state generation
        it('returns a string of the requested length', () => {
            expect(authService.generateRandomString()).toHaveLength(16);
            expect(authService.generateRandomString(24)).toHaveLength(24);
        });
    });

    // SCOPE: createLoginUrl() tests
    describe('createLoginUrl', () => {
        // Test 2: Verifies state & provider are saved on session and the provider authorize URL is returned
        it('stores state and authProvider in session and returns provider authorize URL', () => {
            const session = {};
            mockProvider.getAuthorizeUrl.mockReturnValue('https://accounts.spotify.com/authorize?state=abc');

            const url = authService.createLoginUrl(session, 'youtube');

            expect(getMusicProvider).toHaveBeenCalledWith('youtube');
            expect(session.state).toHaveLength(16);
            expect(session.authProvider).toBe('youtube');
            expect(mockProvider.getAuthorizeUrl).toHaveBeenCalledWith(session.state);
            expect(url).toBe('https://accounts.spotify.com/authorize?state=abc');
        });
    });

    // SCOPE: handleOAuthCallback() tests
    describe('handleOAuthCallback', () => {
        // Test 3: Verifies CSRF protection throws 'state_mismatch' when state is missing or wrong
        it('throws state_mismatch error when state does not match storedState', async () => {
            await expect(
                authService.handleOAuthCallback('spotify', 'auth-code', 'wrong-state', 'expected-state')
            ).rejects.toMatchObject({
                message: 'State mismatch',
                code: 'state_mismatch'
            });

            expect(getMusicProvider).not.toHaveBeenCalled();
        });

        // Test 4: Verifies happy-path OAuth exchange, profile fetch, DB upsert, and returned auth object
        it('exchanges code, fetches profile, upserts user in DB, and returns auth data', async () => {
            mockProvider.exchangeCodeForTokens.mockResolvedValue({
                access_token: 'access-123',
                refresh_token: 'refresh-456',
                expires_in: 3600
            });
            mockProvider.getCurrentUserProfile.mockResolvedValue({
                id: 'user-1',
                display_name: 'Lior'
            });

            const before = Date.now();
            const result = await authService.handleOAuthCallback('spotify', 'code-xyz', 'same-state', 'same-state');

            expect(getMusicProvider).toHaveBeenCalledWith('spotify');
            expect(mockProvider.exchangeCodeForTokens).toHaveBeenCalledWith('code-xyz');
            expect(mockProvider.getCurrentUserProfile).toHaveBeenCalledWith('access-123');
            expect(userRepository.upsertUser).toHaveBeenCalledWith('user-1', 'Lior');
            expect(result).toMatchObject({
                provider: 'spotify',
                accessToken: 'access-123',
                refreshToken: 'refresh-456',
                userId: 'user-1',
                userName: 'Lior'
            });
            expect(result.expiresAt).toBeGreaterThanOrEqual(before + 3600 * 1000);
        });

        // Test 5: Verifies login still succeeds if saving the user to MySQL fails
        it('still completes login if DB user upsert throws an error', async () => {
            mockProvider.exchangeCodeForTokens.mockResolvedValue({
                access_token: 'access-123',
                refresh_token: 'refresh-456',
                expires_in: 3600
            });
            mockProvider.getCurrentUserProfile.mockResolvedValue({
                id: 'user-1',
                display_name: 'Lior'
            });
            userRepository.upsertUser.mockRejectedValue(new Error('DB temporarily down'));

            const result = await authService.handleOAuthCallback('spotify', 'code-xyz', 'same-state', 'same-state');

            expect(result.userId).toBe('user-1');
            expect(result.accessToken).toBe('access-123');
        });

        // Test 6: Verifies provider token exchange failure is mapped to 'invalid_token' error
        it('throws invalid_token error when provider token exchange fails', async () => {
            mockProvider.exchangeCodeForTokens.mockRejectedValue(new Error('Bad OAuth code'));

            await expect(
                authService.handleOAuthCallback('spotify', 'bad-code', 'same-state', 'same-state')
            ).rejects.toMatchObject({
                message: 'Invalid token exchange',
                code: 'invalid_token'
            });
        });
    });

    // SCOPE: checkAndRefreshToken() tests
    describe('checkAndRefreshToken', () => {
        // Test 7: Verifies missing tokens immediately report unauthenticated
        it('returns authenticated: false when session lacks tokens', async () => {
            const result = await authService.checkAndRefreshToken({});
            expect(result).toEqual({ authenticated: false });
        });

        // Test 8: Verifies valid non-expiring token returns authenticated without calling refresh API
        it('returns authenticated: true without refreshing when token is still valid', async () => {
            const session = {
                provider: 'spotify',
                access_token: 'valid-token',
                refresh_token: 'refresh-token',
                expires_at: Date.now() + 30 * 60 * 1000, // 30 minutes left
                userName: 'Lior'
            };

            const result = await authService.checkAndRefreshToken(session);

            expect(mockProvider.refreshAccessToken).not.toHaveBeenCalled();
            expect(result).toEqual({
                authenticated: true,
                user: 'Lior',
                provider: 'spotify'
            });
        });

        // Test 9: Verifies token within 5 minutes of expiry triggers refresh and updates session
        it('refreshes token when within 5 minutes of expiration and updates session', async () => {
            const session = {
                provider: 'youtube',
                access_token: 'old-token',
                refresh_token: 'old-refresh',
                expires_at: Date.now() + 2 * 60 * 1000, // 2 minutes left (< 5 min threshold)
                userName: 'Lior'
            };

            mockProvider.refreshAccessToken.mockResolvedValue({
                access_token: 'new-token',
                refresh_token: 'new-refresh',
                expires_in: 3600
            });

            const result = await authService.checkAndRefreshToken(session);

            expect(getMusicProvider).toHaveBeenCalledWith('youtube');
            expect(mockProvider.refreshAccessToken).toHaveBeenCalledWith('old-refresh');
            expect(session.access_token).toBe('new-token');
            expect(session.refresh_token).toBe('new-refresh');
            expect(result).toEqual({
                authenticated: true,
                user: 'Lior',
                provider: 'youtube'
            });
        });

        // Test 10: Verifies failed refresh destroys session and returns authenticated: false
        it('destroys session and returns authenticated: false when refresh fails', async () => {
            const session = {
                provider: 'spotify',
                access_token: 'expired-token',
                refresh_token: 'bad-refresh',
                expires_at: Date.now() - 1000,
                destroy: jest.fn()
            };

            mockProvider.refreshAccessToken.mockRejectedValue(new Error('Refresh revoked'));

            const result = await authService.checkAndRefreshToken(session);

            expect(session.destroy).toHaveBeenCalledTimes(1);
            expect(result).toEqual({ authenticated: false });
        });
    });
});
