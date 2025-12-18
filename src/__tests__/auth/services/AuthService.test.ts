import { describe, expect, it } from 'vitest';

import { createMockAuthService, createMockUser } from '@/__tests__/auth/mocks/testHelpers';

describe('AuthService', () => {
	it('login: returns INVALID_INPUT when missing fields', async () => {
		const { authService } = createMockAuthService();
		const r1 = await authService.login({});
		expect(r1.ok).toBe(false);
		if (!r1.ok) expect(r1.error.code).toBe('INVALID_INPUT');
	});

	it('login: returns INVALID_CREDENTIALS when user not found', async () => {
		const { authService } = createMockAuthService();
		const r = await authService.login({ tenDangNhap: 'missing', matKhau: 'pw' });
		expect(r.ok).toBe(false);
		if (!r.ok) expect(r.error.code).toBe('INVALID_CREDENTIALS');
	});

	it('login: returns INVALID_CREDENTIALS when password mismatch', async () => {
		const { authService, userRepository } = createMockAuthService();
		userRepository.setUser(createMockUser({ tenDangNhap: 'user1', matKhau: 'pw1' }));
		const r = await authService.login({ tenDangNhap: 'user1', matKhau: 'wrong' });
		expect(r.ok).toBe(false);
		if (!r.ok) expect(r.error.code).toBe('INVALID_CREDENTIALS');
	});

	it('login: returns user + access/refresh tokens on success', async () => {
		const { authService, userRepository } = createMockAuthService();
		userRepository.setUser(createMockUser({ tenDangNhap: 'user1', matKhau: 'pw1' }));
		const r = await authService.login({ tenDangNhap: 'user1', matKhau: 'pw1' });
		expect(r.ok).toBe(true);
		if (!r.ok) return;
		expect(r.value.user.tenDangNhap).toBe('user1');
		expect(r.value.accessToken.token).toContain('mock_access_');
		expect(r.value.refreshToken.token).toContain('mock_refresh_');
	});

	it('authorize: returns UNAUTHENTICATED when missing access token', async () => {
		const { authService } = createMockAuthService();
		const r = await authService.authorize(undefined);
		expect(r.ok).toBe(false);
		if (!r.ok) expect(r.error.code).toBe('UNAUTHENTICATED');
	});

	it('authorize: returns authenticated user for valid token + active session', async () => {
		const { authService, userRepository } = createMockAuthService();
		userRepository.setUser(createMockUser({ tenDangNhap: 'user1', matKhau: 'pw1' }));
		const login = await authService.login({ tenDangNhap: 'user1', matKhau: 'pw1' });
		expect(login.ok).toBe(true);
		if (!login.ok) return;

		const r = await authService.authorize(login.value.accessToken.token);
		expect(r.ok).toBe(true);
		if (!r.ok) return;
		expect(r.value.authenticated).toBe(true);
		expect(r.value.user.tenDangNhap).toBe('user1');
	});

	it('logout: revokes session and makes authorize fail with SESSION_REVOKED', async () => {
		const { authService, userRepository } = createMockAuthService();
		userRepository.setUser(createMockUser({ tenDangNhap: 'user1', matKhau: 'pw1' }));
		const login = await authService.login({ tenDangNhap: 'user1', matKhau: 'pw1' });
		expect(login.ok).toBe(true);
		if (!login.ok) return;

		await authService.logout({ refreshToken: login.value.refreshToken.token });
		const r = await authService.authorize(login.value.accessToken.token);
		expect(r.ok).toBe(false);
		if (!r.ok) expect(r.error.code).toBe('SESSION_REVOKED');
	});

	it('renew: returns UNAUTHENTICATED when missing refresh token', async () => {
		const { authService } = createMockAuthService();
		const r = await authService.renew(undefined);
		expect(r.ok).toBe(false);
		if (!r.ok) expect(r.error.code).toBe('UNAUTHENTICATED');
	});

	it('renew: returns new access token for valid refresh token + active session', async () => {
		const { authService, userRepository } = createMockAuthService();
		userRepository.setUser(createMockUser({ tenDangNhap: 'user1', matKhau: 'pw1' }));
		const login = await authService.login({ tenDangNhap: 'user1', matKhau: 'pw1' });
		expect(login.ok).toBe(true);
		if (!login.ok) return;

		const renew = await authService.renew(login.value.refreshToken.token);
		expect(renew.ok).toBe(true);
		if (!renew.ok) return;
		expect(renew.value.accessToken.token).toContain('mock_access_');
	});
});
