import { NextResponse, type NextRequest } from 'next/server';

import { getAuthService } from '@/app/auth/container';
import { authErrorToHttp, jwtConfig } from '@/app/auth/services/JwtService';

export const runtime = 'nodejs';

/**
 * Đổi mật khẩu người dùng.
 * Input: Cookie `access_token` và JSON body { matKhauHienTai: string, matKhauMoi: string }
 * Success: 200 + { message }
 * Fail: 400/401/500 + { message, code }
 */
export async function POST(request: NextRequest) {
	const authService = getAuthService();

	let body: unknown;
	try {
		body = await request.json();
	} catch {
		return NextResponse.json({ message: 'Body JSON không hợp lệ', code: 'INVALID_INPUT' }, { status: 400 });
	}

	const accessToken = request.cookies.get('access_token')?.value;

	const result = await authService.changePassword({
		accessToken,
		matKhauHienTai: (body as Record<string, unknown>)?.matKhauHienTai,
		matKhauMoi: (body as Record<string, unknown>)?.matKhauMoi,
	});

	if (!result.ok) {
		const mapped = authErrorToHttp(result.error);
		return NextResponse.json(mapped.body, { status: mapped.status });
	}

	return NextResponse.json({ message: 'Đổi mật khẩu thành công' }, { status: 200 });
}

