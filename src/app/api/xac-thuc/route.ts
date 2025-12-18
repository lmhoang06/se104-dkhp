import { NextResponse, type NextRequest } from 'next/server';

import { getAuthService } from '@/app/auth/container';
import { authErrorToHttp } from '@/app/auth/services/JwtService';

export const runtime = 'nodejs';

/**
 * Kiểm tra phiên đăng nhập hiện tại.
 * Input: Cookie `access_token`
 * Success: 200 + { authenticated: true, user }
 * Fail: 401 + { authenticated: false, message, code }
 */
export async function GET(request: NextRequest) {
	const authService = getAuthService();
	const accessToken = request.cookies.get('access_token')?.value;

	const result = await authService.authorize(accessToken);
	if (!result.ok) {
		const mapped = authErrorToHttp(result.error);
		return NextResponse.json({ authenticated: false, ...mapped.body }, { status: mapped.status });
	}

	return NextResponse.json({ authenticated: true, user: result.value.user }, { status: 200 });
}
