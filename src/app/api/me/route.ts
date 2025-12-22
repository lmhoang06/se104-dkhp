import { NextResponse, type NextRequest } from 'next/server';

import { getAuthService } from '@/app/auth/container';
import { authErrorToHttp } from '@/app/auth/services/JwtService';

export const runtime = 'nodejs';

/**
 * Lấy thông tin người dùng hiện tại.
 * Chỉ chấp nhận phương thức GET.
 * Success: 200 + { thongTinCoBan, sinhVien? }
 * Fail: 401/500 + { message, code }
 */
export async function GET(request: NextRequest) {
	const authService = getAuthService();
	const accessToken = request.cookies.get('access_token')?.value;

	const result = await authService.getMe(accessToken);

	if (!result.ok) {
		const mapped = authErrorToHttp(result.error);
		return NextResponse.json(mapped.body, { status: mapped.status });
	}

	return NextResponse.json(result.value, { status: 200 });
}

