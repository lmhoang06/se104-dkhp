import { NextResponse, type NextRequest } from 'next/server';
import { getRouteAccessController } from '@/app/auth/container';
import { getDb } from '@/app/db/drizzle';
import { asc } from 'drizzle-orm';
import { nganh } from '@/db/schema';

export const runtime = 'nodejs';

/**
 * Lấy danh sách ngành.
 * 
 * GET /api/danh-sach-nganh
 */
export async function GET(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/danh-sach-nganh';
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
		const result = await db.query.nganh.findMany({
			orderBy: asc(nganh.tenNganh),
			with: {
				khoa: true,
			},
		});

		const data = result.map((n) => ({
			maNganh: n.maNganh,
			tenNganh: n.tenNganh,
			khoa: n.khoa ? {
				maKhoa: n.khoa.maKhoa,
				tenKhoa: n.khoa.tenKhoa,
			} : null,
		}));

		return NextResponse.json({
			message: 'Lấy danh sách ngành thành công',
			data,
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi lấy danh sách ngành:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi lấy danh sách ngành', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

