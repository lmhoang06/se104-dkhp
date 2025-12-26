import { NextResponse, type NextRequest } from 'next/server';
import { getRouteAccessController } from '@/app/auth/container';
import { getDb } from '@/app/db/drizzle';
import { asc } from 'drizzle-orm';
import { loaiMonHoc } from '@/db/schema';

export const runtime = 'nodejs';

/**
 * Lấy danh sách loại môn học.
 * 
 * GET /api/danh-sach-loai-mon-hoc
 */
export async function GET(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/danh-sach-loai-mon-hoc';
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
		const result = await db.query.loaiMonHoc.findMany({
			orderBy: asc(loaiMonHoc.tenLoaiMonHoc),
		});

		const data = result.map((l) => ({
			maLoaiMonHoc: l.maLoaiMonHoc,
			tenLoaiMonHoc: l.tenLoaiMonHoc,
			soTietMotTinChi: l.soTietMotTinChi,
			giaMotTinChi: l.giaMotTinChi,
		}));

		return NextResponse.json({
			message: 'Lấy danh sách loại môn học thành công',
			data,
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi lấy danh sách loại môn học:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi lấy danh sách loại môn học', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

