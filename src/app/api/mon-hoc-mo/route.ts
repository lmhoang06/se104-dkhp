import { NextResponse, type NextRequest } from 'next/server';
import { getRouteAccessController } from '@/app/auth/container';
import { getDb } from '@/app/db/drizzle';
import { monHocMo, loaiMonHoc } from '@/db/schema';
import { eq, and, inArray } from 'drizzle-orm';
import { fetchThamSo } from '@/app/api/utils/tham-so';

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

	try {
		// 2. Lấy cấu hình học kỳ từ thamso
		const thamSo = await fetchThamSo(['maHocKyHienTai', 'namHocHienTai', 'ngayBatDauDKHP', 'ngayKetThucDKHP']);
		
		const maHocKy = thamSo.MaHocKyHienTai;
		const namHoc = thamSo.NamHocHienTai;

		if (!maHocKy || namHoc === undefined) {
			return NextResponse.json(
				{ message: 'Cấu hình hệ thống lỗi: Thiếu MaHocKyHienTai hoặc NamHocHienTai', code: 'SERVER_MISCONFIG' },
				{ status: 500 }
			);
		}

		const db = getDb();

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
			ngayBatDauDKHP: thamSo.NgayBatDauDKHP ?? null,
			ngayKetThucDKHP: thamSo.NgayKetThucDKHP ?? null
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi lấy danh sách môn học mở:', error);
		if (error instanceof Error && error.message.includes('Không tìm thấy tham số hệ thống')) {
			return NextResponse.json(
				{ message: error.message, code: 'SERVER_MISCONFIG' },
				{ status: 500 }
			);
		}
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi lấy danh sách môn học mở', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

