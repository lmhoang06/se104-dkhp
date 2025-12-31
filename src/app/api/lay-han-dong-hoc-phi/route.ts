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

	// 2. Always use current HocKy from THAMSO (ignore query params to ensure consistency)
	let maHocKy: string | undefined;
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

	if (!maHocKy) {
		return NextResponse.json(
			{ message: 'Cấu hình hệ thống lỗi: Thiếu MaHocKyHienTai', code: 'SERVER_MISCONFIG' },
			{ status: 500 }
		);
	}

	const db = getDb();

	try {
		// 3. Truy vấn học kỳ hiện tại để lấy hạn đóng học phí (hanDongHocPhi is now in HOCKYTRONGNAM)
		const hocKy = await db.query.hocKyTrongNam.findFirst({
			where: eq(hocKyTrongNam.maHocKy, maHocKy),
		});

		if (!hocKy) {
			return NextResponse.json(
				{ message: `Không tìm thấy học kỳ hiện tại với mã '${maHocKy}'`, code: 'HOC_KY_NOT_FOUND' },
				{ status: 404 }
			);
		}

		// 4. Format dữ liệu trả về theo format frontend expects
		// hanDongHocPhi is a date field which Drizzle returns as string in ISO format
		const thoiHanDong = hocKy.hanDongHocPhi 
			? (typeof hocKy.hanDongHocPhi === 'string' 
				? hocKy.hanDongHocPhi.split('T')[0] 
				: new Date(hocKy.hanDongHocPhi).toISOString().split('T')[0])
			: null;
		
		// Format to match frontend HanDongHocPhi type
		const result: Array<{
			maThoiHan: string;
			maHocKy: string;
			namHoc: number;
			thoiHanDong: string | null;
			hocKy: {
				maHocKy: string;
				tenHocKy: string;
			} | null;
		}> = [{
			maThoiHan: hocKy.maHocKy, // Use maHocKy as maThoiHan identifier
			maHocKy: hocKy.maHocKy,
			namHoc: hocKy.namHoc,
			thoiHanDong: thoiHanDong,
			hocKy: {
				maHocKy: hocKy.maHocKy,
				tenHocKy: hocKy.tenHocKy,
			},
		}];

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

