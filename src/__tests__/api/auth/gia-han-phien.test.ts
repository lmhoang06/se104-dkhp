import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createCookieRequest, createMockAuthService, createMockUser, getSetCookieHeaders, readJson } from '@/__tests__/auth/mocks/testHelpers';

let mockAuthService: ReturnType<typeof createMockAuthService>['authService'];

vi.mock('@/app/auth/container', () => {
	return {
		getAuthService: () => mockAuthService,
	};
});

import { POST } from '@/app/api/gia-han-phien/route';

beforeEach(() => {
	const { authService, userRepository } = createMockAuthService();
	mockAuthService = authService;
	userRepository.setUser(createMockUser({ tenDangNhap: 'user1', matKhau: 'pw1' }));
});

describe('POST /api/gia-han-phien', () => {
	it('returns 401 when refresh token cookie is missing', async () => {
		const req = createCookieRequest({});
		const res = await POST(req);
		expect(res.status).toBe(401);
		const json = await readJson(res);
		expect(json.code).toBe('UNAUTHENTICATED');
	});

	it('returns 200 and sets a new access_token cookie for valid refresh token', async () => {
		const login = await mockAuthService.login({ tenDangNhap: 'user1', matKhau: 'pw1' });
		expect(login.ok).toBe(true);
		if (!login.ok) return;

		const req = createCookieRequest({ refresh_token: login.value.refreshToken.token });
		const res = await POST(req);
		expect(res.status).toBe(200);
		const json = await readJson(res);
		expect(json.message).toBe('Gia hạn phiên thành công');

		const setCookies = getSetCookieHeaders(res).join('\n');
		expect(setCookies).toContain('access_token=');
		expect(setCookies).toContain('HttpOnly');
	});

	it('returns 401 when session is revoked', async () => {
		const login = await mockAuthService.login({ tenDangNhap: 'user1', matKhau: 'pw1' });
		expect(login.ok).toBe(true);
		if (!login.ok) return;

		await mockAuthService.logout({ refreshToken: login.value.refreshToken.token });

		const req = createCookieRequest({ refresh_token: login.value.refreshToken.token });
		const res = await POST(req);
		expect(res.status).toBe(401);
		const json = await readJson(res);
		expect(json.code).toBe('SESSION_REVOKED');
	});
});
