import { NextResponse, type NextRequest } from 'next/server';
import { getRouteAccessController } from '@/app/auth/container';
import { getDb } from '@/app/db/drizzle';
import { asc } from 'drizzle-orm';
import { doiTuong } from '@/db/schema';

export const runtime = 'nodejs';

/**
 * Lấy danh sách đối tượng (ưu tiên, miễn giảm học phí).
 * 
 * GET /api/danh-sach-doi-tuong
 */
export async function GET(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/danh-sach-doi-tuong';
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
		const result = await db.query.doiTuong.findMany({
			orderBy: asc(doiTuong.tenDoiTuong),
		});

		const data = result.map((d) => ({
			maDoiTuong: d.maDoiTuong,
			tenDoiTuong: d.tenDoiTuong,
			tiLeGiamHocPhi: d.tiLeGiamHocPhi,
		}));

		return NextResponse.json({
			message: 'Lấy danh sách đối tượng thành công',
			data,
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi lấy danh sách đối tượng:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi lấy danh sách đối tượng', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

