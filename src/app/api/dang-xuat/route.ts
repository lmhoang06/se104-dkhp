import { NextResponse, type NextRequest } from 'next/server';

import { getAuthService } from '@/app/auth/container';

export const runtime = 'nodejs';

/**
 * Đăng xuất người dùng.
 * Input: Cookie `access_token` và/hoặc `refresh_token`
 * Success: 200 + { message } và xóa cookie `access_token`, `refresh_token`
 * Fail: 200 + { message } (luôn xóa cookie ở phía client)
 */
export async function POST(request: NextRequest) {
	const authService = getAuthService();

	const accessToken = request.cookies.get('access_token')?.value;
	const refreshToken = request.cookies.get('refresh_token')?.value;

	await authService.logout({ accessToken, refreshToken });

	const secure = process.env.NODE_ENV === 'production';
	const res = NextResponse.json({ message: 'Đăng xuất thành công' }, { status: 200 });

	res.cookies.set('access_token', '', {
		httpOnly: true,
		secure,
		sameSite: 'lax',
		path: '/',
		maxAge: 0,
	});
	res.cookies.set('refresh_token', '', {
		httpOnly: true,
		secure,
		sameSite: 'lax',
		path: '/',
		maxAge: 0,
	});

	return res;
}
