import { NextResponse } from 'next/server';

import { getAuthService } from '@/app/auth/container';
import { authErrorToHttp, jwtConfig } from '@/app/auth/services/JwtService';

export const runtime = 'nodejs';

/**
 * Đăng nhập người dùng.
 * Input: JSON { tenDangNhap: string, matKhau: string }
 * Success: 200 + { message, user } và set cookie `access_token`, `refresh_token`
 * Fail: 400/401/500 + { message, code }
 */
export async function POST(request: Request) {
	const authService = getAuthService();

	let body: unknown;
	try {
		body = await request.json();
	} catch {
		return NextResponse.json({ message: 'Body JSON không hợp lệ', code: 'INVALID_INPUT' }, { status: 400 });
	}

	const result = await authService.login(body as { tenDangNhap?: unknown; matKhau?: unknown });
	if (!result.ok) {
		const mapped = authErrorToHttp(result.error);
		return NextResponse.json(mapped.body, { status: mapped.status });
	}

	const { user, accessToken, refreshToken } = result.value;
	const secure = process.env.NODE_ENV === 'production';

	const res = NextResponse.json({ message: 'Đăng nhập thành công', user }, { status: 200 });
	res.cookies.set('access_token', accessToken.token, {
		httpOnly: true,
		secure,
		sameSite: 'lax',
		path: '/',
		maxAge: jwtConfig.accessExpiresSeconds,
	});
	res.cookies.set('refresh_token', refreshToken.token, {
		httpOnly: true,
		secure,
		sameSite: 'lax',
		path: '/',
		maxAge: jwtConfig.refreshExpiresSeconds,
	});

	return res;
}
