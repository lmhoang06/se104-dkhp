import { NextResponse, type NextRequest } from 'next/server';
import { getRouteAccessController } from '@/app/auth/container';
import { getDb } from '@/app/db/drizzle';
import { hanDongHocPhi } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { fetchThamSo } from '@/app/api/utils/tham-so';

export const runtime = 'nodejs';

/**
 * Lấy danh sách hạn đóng học phí.
 * 
 * GET /api/lay-han-dong-hoc-phi
 * Query params (optional):
 *   - maHocKy: lọc theo mã học kỳ (mặc định lấy từ THAMSO)
 *   - namHoc: lọc theo năm học (mặc định lấy từ THAMSO)
 */
export async function GET(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/lay-han-dong-hoc-phi';
	const accessToken = request.cookies.get('access_token')?.value;
	const routeAccessController = getRouteAccessController();

	const accessResult = await routeAccessController.checkAccess(pathname, accessToken);
	if (!accessResult.allowed) {
		if (accessResult.reason === 'UNAUTHENTICATED') {
			return NextResponse.json({ message: 'Chưa đăng nhập', code: 'UNAUTHENTICATED' }, { status: 401 });
		}
		return NextResponse.json({ message: 'Không có quyền thực hiện thao tác này', code: 'INSUFFICIENT_PERMISSIONS' }, { status: 403 });
	}

	// 2. Lấy query params hoặc sử dụng giá trị từ THAMSO
	const searchParams = request.nextUrl.searchParams;
	const maHocKyParam = searchParams.get('maHocKy')?.trim();
	const namHocParam = searchParams.get('namHoc')?.trim();

	let maHocKy: string | undefined = maHocKyParam;
	let namHoc: number | undefined = namHocParam ? parseInt(namHocParam, 10) : undefined;

	// Nếu không có query params, lấy từ THAMSO
	if (!maHocKy || namHoc === undefined || isNaN(namHoc)) {
		try {
			const thamSo = await fetchThamSo(['maHocKyHienTai', 'namHocHienTai']);
			maHocKy = maHocKy || thamSo.MaHocKyHienTai;
			namHoc = namHoc || thamSo.NamHocHienTai;
		} catch (error) {
			console.error('Lỗi khi lấy tham số hệ thống:', error);
			return NextResponse.json(
				{ message: 'Không thể lấy tham số hệ thống', code: 'THAMSO_ERROR' },
				{ status: 500 }
			);
		}
	}

	if (!maHocKy || namHoc === undefined || isNaN(namHoc)) {
		return NextResponse.json(
			{ message: 'Thiếu mã học kỳ hoặc năm học', code: 'MISSING_PARAMS' },
			{ status: 400 }
		);
	}

	const db = getDb();

	try {
		// 3. Truy vấn danh sách hạn đóng học phí
		const deadlines = await db.query.hanDongHocPhi.findMany({
			where: and(
				eq(hanDongHocPhi.maHocKy, maHocKy),
				eq(hanDongHocPhi.namHoc, namHoc)
			),
			with: {
				hocKy: true,
			},
		});

		// 4. Format dữ liệu trả về
		const result = deadlines.map((item) => ({
			maThoiHan: item.maThoiHan,
			maHocKy: item.maHocKy,
			namHoc: item.namHoc,
			thoiHanDong: item.thoiHanDong,
			hocKy: item.hocKy ? {
				maHocKy: item.hocKy.maHocKy,
				tenHocKy: item.hocKy.tenHocKy,
			} : null,
		}));

		return NextResponse.json({
			message: 'Lấy danh sách hạn đóng học phí thành công',
			data: result,
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi lấy danh sách hạn đóng học phí:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi lấy danh sách hạn đóng học phí', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

