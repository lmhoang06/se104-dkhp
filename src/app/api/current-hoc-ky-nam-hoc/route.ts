import { NextResponse, type NextRequest } from 'next/server';
import { getRouteAccessController } from '@/app/auth/container';
import { fetchThamSo } from '@/app/api/utils/tham-so';

export const runtime = 'nodejs';

/**
 * Lấy học kỳ và năm học hiện tại từ thamso.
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

	try {
		// 2. Lấy cấu hình học kỳ từ thamso
		const thamSo = await fetchThamSo(['maHocKyHienTai', 'namHocHienTai']);
		
		const maHocKy = thamSo.MaHocKyHienTai;
		const namHoc = thamSo.NamHocHienTai;

		if (!maHocKy || namHoc === undefined) {
			return NextResponse.json(
				{ message: 'Cấu hình hệ thống lỗi: Thiếu MaHocKyHienTai hoặc NamHocHienTai', code: 'SERVER_MISCONFIG' },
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
	} catch (error) {
		console.error('Lỗi khi lấy học kỳ và năm học hiện tại:', error);
		if (error instanceof Error && error.message.includes('Không tìm thấy tham số hệ thống')) {
			return NextResponse.json(
				{ message: error.message, code: 'SERVER_MISCONFIG' },
				{ status: 500 }
			);
		}
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi lấy học kỳ và năm học hiện tại', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

