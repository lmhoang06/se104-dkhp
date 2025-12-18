import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createInvalidJsonRequest, createJsonRequest, createMockAuthService, createMockUser, getSetCookieHeaders, readJson } from '@/__tests__/auth/mocks/testHelpers';

let mockAuthService: ReturnType<typeof createMockAuthService>['authService'];

vi.mock('@/app/auth/container', () => {
	return {
		getAuthService: () => mockAuthService,
	};
});

import { POST } from '@/app/api/dang-nhap/route';

beforeEach(() => {
	const { authService, userRepository } = createMockAuthService();
	mockAuthService = authService;
	userRepository.setUser(createMockUser({ tenDangNhap: 'user1', matKhau: 'pw1' }));
});

describe('POST /api/dang-nhap', () => {
	it('returns 200, user data, and sets cookies for valid credentials', async () => {
		const req = createJsonRequest('http://localhost/api/dang-nhap', { tenDangNhap: 'user1', matKhau: 'pw1' });
		const res = await POST(req);
		expect(res.status).toBe(200);

		const json = await readJson(res);
		expect(json.message).toBe('Đăng nhập thành công');
		expect(json.user).toMatchObject({ tenDangNhap: 'user1', maNguoiDung: 'u1' });

		const setCookies = getSetCookieHeaders(res);
		expect(setCookies.join('\n')).toContain('access_token=');
		expect(setCookies.join('\n')).toContain('refresh_token=');
		expect(setCookies.join('\n')).toContain('HttpOnly');
	});

	it('returns 400 for invalid JSON', async () => {
		const req = createInvalidJsonRequest('http://localhost/api/dang-nhap');
		const res = await POST(req);
		expect(res.status).toBe(400);
		const json = await readJson(res);
		expect(json.code).toBe('INVALID_INPUT');
	});

	it('returns 400 when tenDangNhap is missing', async () => {
		const req = createJsonRequest('http://localhost/api/dang-nhap', { matKhau: 'pw1' });
		const res = await POST(req);
		expect(res.status).toBe(400);
		const json = await readJson(res);
		expect(json.code).toBe('INVALID_INPUT');
	});

	it('returns 400 when matKhau is missing', async () => {
		const req = createJsonRequest('http://localhost/api/dang-nhap', { tenDangNhap: 'user1' });
		const res = await POST(req);
		expect(res.status).toBe(400);
		const json = await readJson(res);
		expect(json.code).toBe('INVALID_INPUT');
	});

	it('returns 401 when user not found', async () => {
		const req = createJsonRequest('http://localhost/api/dang-nhap', { tenDangNhap: 'missing', matKhau: 'pw1' });
		const res = await POST(req);
		expect(res.status).toBe(401);
		const json = await readJson(res);
		expect(json.code).toBe('INVALID_CREDENTIALS');
	});

	it('returns 401 when password is wrong', async () => {
		const req = createJsonRequest('http://localhost/api/dang-nhap', { tenDangNhap: 'user1', matKhau: 'wrong' });
		const res = await POST(req);
		expect(res.status).toBe(401);
		const json = await readJson(res);
		expect(json.code).toBe('INVALID_CREDENTIALS');
	});
});
