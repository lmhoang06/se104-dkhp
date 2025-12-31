import { NextResponse, type NextRequest } from 'next/server';
import { getRouteAccessController } from '@/app/auth/container';
import { getDb } from '@/app/db/drizzle';
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { hocKyTrongNam } from '@/db/schema'; // Required for db.query.hocKyTrongNam type inference

export const runtime = 'nodejs';

/**
 * Lấy danh sách năm học có dữ liệu trong hệ thống.
 * 
 * GET /api/danh-sach-nam-hoc
 * 
 * Note: Now queries from HOCKYTRONGNAM table which contains NamHoc field.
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
		// Lấy danh sách năm học từ HOCKYTRONGNAM
		const hocKyList = await db.query.hocKyTrongNam.findMany();

		// Extract unique namHoc values
		const allNamHoc = new Set<number>();
		hocKyList.forEach((hocKy) => allNamHoc.add(hocKy.namHoc));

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

