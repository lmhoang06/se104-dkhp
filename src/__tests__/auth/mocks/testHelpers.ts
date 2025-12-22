import { AuthService } from '@/app/auth/services/AuthService';

import type { UserWithPasswordHash } from '@/app/auth/types';

import { MockJwtService } from './MockJwtService';
import { MockPasswordHasher } from './MockPasswordHasher';
import { MockSessionCache } from './MockSessionCache';
import { MockUserRepository } from './MockUserRepository';

export function createMockUser(overrides: Partial<UserWithPasswordHash> = {}): UserWithPasswordHash {
	return {
		maNguoiDung: 'u1',
		hoTen: 'Nguyễn Văn A',
		maVaiTro: 'SV',
		tenDangNhap: 'user1',
		matKhau: 'pw1',
		...overrides,
	};
}

export function createMockAuthService() {
	const userRepository = new MockUserRepository();
	const passwordHasher = new MockPasswordHasher();
	const jwtService = new MockJwtService();
	const sessionCache = new MockSessionCache();

	const authService = new AuthService({
		userRepository,
		passwordHasher,
		jwtService,
		sessionCache,
	});

	return { authService, userRepository, passwordHasher, jwtService, sessionCache };
}

export async function readJson<T = unknown>(res: Response): Promise<T> {
	return (await res.json()) as T;
}

export function createJsonRequest(url: string, body: unknown): Request {
	return new Request(url, {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify(body),
	});
}

export function createInvalidJsonRequest(url: string): Request {
	return new Request(url, {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: 'not-json',
	});
}

export type CookieRequest = {
	cookies: {
		get: (name: string) => { value: string } | undefined;
	};
};

export function createCookieRequest(cookies: Record<string, string | undefined>): CookieRequest {
	return {
		cookies: {
			get: (name: string) => {
				const value = cookies[name];
				return value ? { value } : undefined;
			},
		},
	};
}

export function getSetCookieHeaders(res: Response): string[] {
	const headers: Headers & { getSetCookie?: () => string[] } = res.headers as Headers & {
		getSetCookie?: () => string[];
	};

	if (typeof headers.getSetCookie === 'function') {
		return headers.getSetCookie();
	}

	const single = res.headers.get('set-cookie');
	return single ? [single] : [];
}
