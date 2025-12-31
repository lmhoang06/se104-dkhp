import { NextResponse, type NextRequest } from 'next/server';
import { getRouteAccessController } from '@/app/auth/container';
import { getDb } from '@/app/db/drizzle';
import { hocKyTrongNam } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { fetchThamSo } from '@/app/api/utils/tham-so';

export const runtime = 'nodejs';

/**
 * Lấy hạn đóng học phí cho học kỳ.
 * 
 * GET /api/lay-han-dong-hoc-phi
 * Query params (optional):
 *   - maHocKy: lọc theo mã học kỳ (mặc định lấy từ THAMSO)
 * 
 * Note: hanDongHocPhi is now a column in HOCKYTRONGNAM table, not a separate table.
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

	let maHocKy: string | undefined = maHocKyParam;

	// Nếu không có query params, lấy từ THAMSO
	if (!maHocKy) {
		try {
			const thamSo = await fetchThamSo(['maHocKyHienTai']);
			maHocKy = thamSo.MaHocKyHienTai;
		} catch (error) {
			console.error('Lỗi khi lấy tham số hệ thống:', error);
			return NextResponse.json(
				{ message: 'Không thể lấy tham số hệ thống', code: 'THAMSO_ERROR' },
				{ status: 500 }
			);
		}
	}

	if (!maHocKy) {
		return NextResponse.json(
			{ message: 'Thiếu mã học kỳ', code: 'MISSING_PARAMS' },
			{ status: 400 }
		);
	}

	const db = getDb();

	try {
		// 3. Truy vấn học kỳ để lấy hạn đóng học phí (hanDongHocPhi is now in HOCKYTRONGNAM)
		const hocKy = await db.query.hocKyTrongNam.findFirst({
			where: eq(hocKyTrongNam.maHocKy, maHocKy),
		});

		if (!hocKy) {
			return NextResponse.json(
				{ message: `Không tìm thấy học kỳ với mã '${maHocKy}'`, code: 'HOC_KY_NOT_FOUND' },
				{ status: 404 }
			);
		}

		// 4. Format dữ liệu trả về
		// hanDongHocPhi is a date field which Drizzle returns as string in ISO format
		const hanDongHocPhiStr = hocKy.hanDongHocPhi 
			? (typeof hocKy.hanDongHocPhi === 'string' 
				? hocKy.hanDongHocPhi.split('T')[0] 
				: new Date(hocKy.hanDongHocPhi).toISOString().split('T')[0])
			: null;
		
		const result = {
			maHocKy: hocKy.maHocKy,
			tenHocKy: hocKy.tenHocKy,
			namHoc: hocKy.namHoc,
			hanDongHocPhi: hanDongHocPhiStr,
		};

		return NextResponse.json({
			message: 'Lấy hạn đóng học phí thành công',
			data: result,
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi lấy hạn đóng học phí:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi lấy hạn đóng học phí', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

