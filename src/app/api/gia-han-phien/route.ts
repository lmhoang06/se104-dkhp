import { NextResponse, type NextRequest } from 'next/server';

import { getAuthService } from '@/app/auth/container';
import { authErrorToHttp, jwtConfig } from '@/app/auth/services/JwtService';

export const runtime = 'nodejs';

/**
 * Gia hạn phiên đăng nhập bằng refresh token.
 * Input: Cookie `refresh_token`
 * Success: 200 + { message } và set cookie `access_token` mới
 * Fail: 401/500 + { message, code }
 */
export async function POST(request: NextRequest) {
	const authService = getAuthService();
	const refreshToken = request.cookies.get('refresh_token')?.value;

	const result = await authService.renew(refreshToken);
	if (!result.ok) {
		const mapped = authErrorToHttp(result.error);
		return NextResponse.json(mapped.body, { status: mapped.status });
	}

	const secure = process.env.NODE_ENV === 'production';
	const res = NextResponse.json({ message: 'Gia hạn phiên thành công' }, { status: 200 });
	res.cookies.set('access_token', result.value.accessToken.token, {
		httpOnly: true,
		secure,
		sameSite: 'lax',
		path: '/',
		maxAge: jwtConfig.accessExpiresSeconds,
	});

	return res;
}
