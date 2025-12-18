import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createCookieRequest, createMockAuthService, createMockUser, getSetCookieHeaders, readJson } from '@/__tests__/auth/mocks/testHelpers';

let mockAuthService: ReturnType<typeof createMockAuthService>['authService'];

vi.mock('@/app/auth/container', () => {
	return {
		getAuthService: () => mockAuthService,
	};
});

import { POST } from '@/app/api/dang-xuat/route';

beforeEach(() => {
	const { authService, userRepository } = createMockAuthService();
	mockAuthService = authService;
	userRepository.setUser(createMockUser({ tenDangNhap: 'user1', matKhau: 'pw1' }));
});

describe('POST /api/dang-xuat', () => {
	it('always returns 200 and clears cookies even when no tokens are present', async () => {
		const req = createCookieRequest({});
		const res = await POST(req);
		expect(res.status).toBe(200);
		const json = await readJson(res);
		expect(json.message).toBe('Đăng xuất thành công');

		const setCookies = getSetCookieHeaders(res).join('\n');
		expect(setCookies).toContain('access_token=');
		expect(setCookies).toContain('refresh_token=');
	});

	it('returns 200 and clears cookies when access token is present', async () => {
		// create a valid session by logging in through the service
		const login = await mockAuthService.login({ tenDangNhap: 'user1', matKhau: 'pw1' });
		expect(login.ok).toBe(true);
		if (!login.ok) return;

		const req = createCookieRequest({ access_token: login.value.accessToken.token });
		const res = await POST(req);
		expect(res.status).toBe(200);

		const setCookies = getSetCookieHeaders(res).join('\n');
		expect(setCookies).toContain('access_token=');
		expect(setCookies).toContain('refresh_token=');
	});

	it('returns 200 and clears cookies when refresh token is present', async () => {
		const login = await mockAuthService.login({ tenDangNhap: 'user1', matKhau: 'pw1' });
		expect(login.ok).toBe(true);
		if (!login.ok) return;

		const req = createCookieRequest({ refresh_token: login.value.refreshToken.token });
		const res = await POST(req);
		expect(res.status).toBe(200);

		const setCookies = getSetCookieHeaders(res).join('\n');
		expect(setCookies).toContain('access_token=');
		expect(setCookies).toContain('refresh_token=');
	});
});
