import { NextResponse, type NextRequest } from 'next/server';
import { getRouteAccessController } from '@/app/auth/container';
import { getDb } from '@/app/db/drizzle';
import { phieuDangKyHocPhan, monHocMo } from '@/db/schema';
import { sql, desc } from 'drizzle-orm';

export const runtime = 'nodejs';

/**
 * Lấy danh sách năm học có dữ liệu trong hệ thống.
 * 
 * GET /api/danh-sach-nam-hoc
 */
export async function GET(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/danh-sach-nam-hoc';
	const accessToken = request.cookies.get('access_token')?.value;
	const routeAccessController = getRouteAccessController();

	const accessResult = await routeAccessController.checkAccess(pathname, accessToken);
	if (!accessResult.allowed) {
		if (accessResult.reason === 'UNAUTHENTICATED') {
			return NextResponse.json({ message: 'Chưa đăng nhập', code: 'UNAUTHENTICATED' }, { status: 401 });
		}
		return NextResponse.json({ message: 'Không có quyền thực hiện thao tác này', code: 'INSUFFICIENT_PERMISSIONS' }, { status: 403 });
	}

	const db = getDb();

	try {
		// Lấy danh sách năm học từ PHIEUDANGKYHOCPHAN và MONHOCMO
		const namHocFromPhieu = await db
			.selectDistinct({ namHoc: phieuDangKyHocPhan.namHoc })
			.from(phieuDangKyHocPhan);

		const namHocFromMonHocMo = await db
			.selectDistinct({ namHoc: monHocMo.namHoc })
			.from(monHocMo);

		// Kết hợp và loại bỏ trùng lặp
		const allNamHoc = new Set<number>();
		namHocFromPhieu.forEach((item) => allNamHoc.add(item.namHoc));
		namHocFromMonHocMo.forEach((item) => allNamHoc.add(item.namHoc));

		// Sắp xếp giảm dần
		const sortedNamHoc = Array.from(allNamHoc).sort((a, b) => b - a);

		return NextResponse.json({
			message: 'Lấy danh sách năm học thành công',
			data: sortedNamHoc,
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi lấy danh sách năm học:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi lấy danh sách năm học', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

