import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createCookieRequest, createMockAuthService, createMockUser, readJson } from '@/__tests__/auth/mocks/testHelpers';

let mockAuthService: ReturnType<typeof createMockAuthService>['authService'];

vi.mock('@/app/auth/container', () => {
	return {
		getAuthService: () => mockAuthService,
	};
});

import { GET } from '@/app/api/xac-thuc/route';

beforeEach(() => {
	const { authService, userRepository } = createMockAuthService();
	mockAuthService = authService;
	userRepository.setUser(createMockUser({ tenDangNhap: 'user1', matKhau: 'pw1' }));
});

describe('GET /api/xac-thuc', () => {
	it('returns 401 when access token cookie is missing', async () => {
		const req = createCookieRequest({});
		const res = await GET(req);
		expect(res.status).toBe(401);
		const json = await readJson(res);
		expect(json.authenticated).toBe(false);
		expect(json.code).toBe('UNAUTHENTICATED');
	});

	it('returns 200 and authenticated=true for a valid access token', async () => {
		const login = await mockAuthService.login({ tenDangNhap: 'user1', matKhau: 'pw1' });
		expect(login.ok).toBe(true);
		if (!login.ok) return;

		const req = createCookieRequest({ access_token: login.value.accessToken.token });
		const res = await GET(req);
		expect(res.status).toBe(200);
		const json = await readJson(res);
		expect(json.authenticated).toBe(true);
		expect(json.user).toMatchObject({ tenDangNhap: 'user1', maNguoiDung: 'u1' });
	});

	it('returns 401 when session was revoked', async () => {
		const login = await mockAuthService.login({ tenDangNhap: 'user1', matKhau: 'pw1' });
		expect(login.ok).toBe(true);
		if (!login.ok) return;

		await mockAuthService.logout({ refreshToken: login.value.refreshToken.token });

		const req = createCookieRequest({ access_token: login.value.accessToken.token });
		const res = await GET(req);
		expect(res.status).toBe(401);
		const json = await readJson(res);
		expect(json.code).toBe('SESSION_REVOKED');
	});
});
