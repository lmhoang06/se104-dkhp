import { NextResponse, type NextRequest } from 'next/server';
import { getRouteAccessController } from '@/app/auth/container';
import { getDb } from '@/app/db/drizzle';
import { phieuDangKyHocPhan, monHocMo, hocKyTrongNam } from '@/db/schema';
import { eq, inArray } from 'drizzle-orm';

export const runtime = 'nodejs';

/**
 * Lấy danh sách học kỳ có dữ liệu trong hệ thống.
 * 
 * GET /api/danh-sach-hoc-ky?namHoc=2024
 * Query params:
 *   - namHoc: lọc theo năm học (bắt buộc)
 */
export async function GET(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/danh-sach-hoc-ky';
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
	const namHocParam = searchParams.get('namHoc')?.trim();

	if (!namHocParam) {
		return NextResponse.json(
			{ message: 'Thiếu tham số namHoc', code: 'MISSING_NAM_HOC' },
			{ status: 400 }
		);
	}

	const namHoc = parseInt(namHocParam, 10);
	if (isNaN(namHoc)) {
		return NextResponse.json(
			{ message: 'Năm học không hợp lệ', code: 'INVALID_NAM_HOC' },
			{ status: 400 }
		);
	}

	const db = getDb();

	try {
		// Lấy danh sách học kỳ từ PHIEUDANGKYHOCPHAN và MONHOCMO cho năm học cụ thể
		const hocKyFromPhieu = await db
			.selectDistinct({ maHocKy: phieuDangKyHocPhan.maHocKy })
			.from(phieuDangKyHocPhan)
			.where(eq(phieuDangKyHocPhan.namHoc, namHoc));

		const hocKyFromMonHocMo = await db
			.selectDistinct({ maHocKy: monHocMo.maHocKy })
			.from(monHocMo)
			.where(eq(monHocMo.namHoc, namHoc));

		// Kết hợp và loại bỏ trùng lặp
		const allMaHocKy = new Set<string>();
		hocKyFromPhieu.forEach((item) => allMaHocKy.add(item.maHocKy));
		hocKyFromMonHocMo.forEach((item) => allMaHocKy.add(item.maHocKy));

		// Lấy thông tin chi tiết từ HOCKYTRONGNAM
		const hocKyList = await db.query.hocKyTrongNam.findMany({
			where: inArray(hocKyTrongNam.maHocKy, Array.from(allMaHocKy)),
		});

		// Sắp xếp theo mã học kỳ
		const sortedHocKy = hocKyList
			.filter((h) => allMaHocKy.has(h.maHocKy))
			.map((h) => ({
				maHocKy: h.maHocKy,
				tenHocKy: h.tenHocKy,
			}))
			.sort((a, b) => a.maHocKy.localeCompare(b.maHocKy));

		return NextResponse.json({
			message: 'Lấy danh sách học kỳ thành công',
			data: sortedHocKy,
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi lấy danh sách học kỳ:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi lấy danh sách học kỳ', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

