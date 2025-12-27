import { NextResponse, type NextRequest } from 'next/server';
import { getRouteAccessController } from '@/app/auth/container';
import { getDb } from '@/app/db/drizzle';
import { monHocMo, loaiMonHoc } from '@/db/schema';
import { eq, and, inArray } from 'drizzle-orm';

export const runtime = 'nodejs';

/**
 * Lấy danh sách môn học mở trong học kỳ hiện tại.
 * 
 * GET /api/mon-hoc-mo
 */
export async function GET(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập (SV-DKHP)
	const pathname = '/dang-ky-hoc-phan'; // We use the page's permission for simplicity, or we could add a specific API entry
	const accessToken = request.cookies.get('access_token')?.value;
	const routeAccessController = getRouteAccessController();
	
	const accessResult = await routeAccessController.checkAccess(pathname, accessToken);
	if (!accessResult.allowed) {
		if (accessResult.reason === 'UNAUTHENTICATED') {
			return NextResponse.json({ message: 'Chưa đăng nhập', code: 'UNAUTHENTICATED' }, { status: 401 });
		}
		return NextResponse.json({ message: 'Không có quyền truy cập', code: 'INSUFFICIENT_PERMISSIONS' }, { status: 403 });
	}

	// 2. Lấy cấu hình học kỳ từ environment variables
	const maHocKy = process.env.MAHOCKY;
	const namHocStr = process.env.NAMHOC;
	const namHoc = namHocStr ? parseInt(namHocStr, 10) : NaN;

	if (!maHocKy || isNaN(namHoc)) {
		return NextResponse.json(
			{ message: 'Cấu hình hệ thống lỗi: Thiếu MAHOCKY hoặc NAMHOC', code: 'SERVER_MISCONFIG' },
			{ status: 500 }
		);
	}

	const db = getDb();

	try {
		// 3. Truy vấn danh sách môn học mở
		const courses = await db.query.monHocMo.findMany({
			where: and(
				eq(monHocMo.maHocKy, maHocKy),
				eq(monHocMo.namHoc, namHoc)
			),
			with: {
				monHoc: true
			}
		});

		// 4. Lấy cấu hình số tiết một tín chỉ cho các loại môn học từ database
		const uniqueLoaiMonHoc = Array.from(new Set(courses.map(c => c.monHoc.maLoaiMonHoc)));
		
		const loaiMonHocList = await db.query.loaiMonHoc.findMany({
			where: inArray(loaiMonHoc.maLoaiMonHoc, uniqueLoaiMonHoc),
		});
		
		const config: Record<string, number> = {};
		for (const loai of loaiMonHocList) {
			config[loai.maLoaiMonHoc] = loai.soTietMotTinChi;
		}

		return NextResponse.json({
			maHocKy,
			namHoc,
			courses,
			config,
			hanDkhp: process.env.HAN_DKHP ?? null
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi lấy danh sách môn học mở:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi lấy danh sách môn học mở', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

