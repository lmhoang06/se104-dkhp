import { NextResponse, type NextRequest } from 'next/server';
import { getRouteAccessController } from '@/app/auth/container';
import { getDb } from '@/app/db/drizzle';
import { asc, ilike, eq, and, SQL } from 'drizzle-orm';
import { xaPhuong } from '@/db/schema';

export const runtime = 'nodejs';

/**
 * Lấy danh sách xã/phường.
 * 
 * GET /api/danh-sach-xa-phuong
 * Query params:
 *   - maTinhThanh: lọc theo mã tỉnh thành (chính xác)
 *   - search: tìm kiếm theo tên xã phường (gần đúng)
 *   - limit: giới hạn số lượng kết quả (mặc định 100)
 */
export async function GET(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/danh-sach-xa-phuong';
	const accessToken = request.cookies.get('access_token')?.value;
	const routeAccessController = getRouteAccessController();

	const accessResult = await routeAccessController.checkAccess(pathname, accessToken);
	if (!accessResult.allowed) {
		if (accessResult.reason === 'UNAUTHENTICATED') {
			return NextResponse.json({ message: 'Chưa đăng nhập', code: 'UNAUTHENTICATED' }, { status: 401 });
		}
		return NextResponse.json({ message: 'Không có quyền thực hiện thao tác này', code: 'INSUFFICIENT_PERMISSIONS' }, { status: 403 });
	}

	// 2. Lấy query params
	const searchParams = request.nextUrl.searchParams;
	const maTinhThanhParam = searchParams.get('maTinhThanh')?.trim();
	const searchParam = searchParams.get('search')?.trim();
	const limitParam = searchParams.get('limit');
	const limit = limitParam ? parseInt(limitParam, 10) : 100;

	const db = getDb();

	try {
		// 3. Xây dựng filter conditions
		const filters: SQL[] = [];

		if (maTinhThanhParam) {
			filters.push(eq(xaPhuong.maTinhThanh, maTinhThanhParam));
		}

		if (searchParam) {
			filters.push(ilike(xaPhuong.tenXaPhuong, `%${searchParam}%`));
		}

		const result = await db.query.xaPhuong.findMany({
			where: filters.length > 0 ? and(...filters) : undefined,
			orderBy: asc(xaPhuong.tenXaPhuong),
			limit: limit > 0 && limit <= 1000 ? limit : 100,
			with: {
				tinhThanh: true,
			},
		});

		const data = result.map((x) => ({
			maXaPhuong: x.maXaPhuong,
			tenXaPhuong: x.tenXaPhuong,
			vungSauVungXa: x.vungSauVungXa,
			tinhThanh: x.tinhThanh ? {
				maTinhThanh: x.tinhThanh.maTinhThanh,
				tenTinhThanh: x.tinhThanh.tenTinhThanh,
			} : null,
		}));

		return NextResponse.json({
			message: 'Lấy danh sách xã/phường thành công',
			data,
			total: data.length,
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi lấy danh sách xã/phường:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi lấy danh sách xã/phường', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

