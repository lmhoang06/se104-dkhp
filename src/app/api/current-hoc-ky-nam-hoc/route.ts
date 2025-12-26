import { NextResponse, type NextRequest } from 'next/server';
import { getRouteAccessController } from '@/app/auth/container';

export const runtime = 'nodejs';

/**
 * Lấy học kỳ và năm học hiện tại từ environment variables.
 * 
 * GET /api/current-hoc-ky-nam-hoc
 */
export async function GET(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/current-hoc-ky-nam-hoc';
	const accessToken = request.cookies.get('access_token')?.value;
	const routeAccessController = getRouteAccessController();

	const accessResult = await routeAccessController.checkAccess(pathname, accessToken);
	if (!accessResult.allowed) {
		if (accessResult.reason === 'UNAUTHENTICATED') {
			return NextResponse.json({ message: 'Chưa đăng nhập', code: 'UNAUTHENTICATED' }, { status: 401 });
		}
		return NextResponse.json({ message: 'Không có quyền thực hiện thao tác này', code: 'INSUFFICIENT_PERMISSIONS' }, { status: 403 });
	}

	// 2. Lấy cấu hình học kỳ từ environment variables
	const maHocKy = process.env.MAHOCKY;
	const namHocStr = process.env.NAMHOC;
	const namHoc = namHocStr ? parseInt(namHocStr, 10) : NaN;

	if (!maHocKy || isNaN(namHoc)) {
		return NextResponse.json(
			{ message: 'Cấu hình hệ thống lỗi: Thiếu MAHOCKY hoặc NAMHOC', code: 'SERVER_MISCONFIG' },
			{ status: 500 }
		);
	}

	return NextResponse.json({
		message: 'Lấy học kỳ và năm học hiện tại thành công',
		data: {
			maHocKy,
			namHoc,
		},
	}, { status: 200 });
}

