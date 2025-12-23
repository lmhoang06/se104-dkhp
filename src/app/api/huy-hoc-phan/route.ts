import { NextResponse, type NextRequest } from 'next/server';
import { getAuthService, getRouteAccessController } from '@/app/auth/container';
import { authErrorToHttp } from '@/app/auth/services/JwtService';
import { getDb } from '@/app/db/drizzle';
import { phieuDangKyHocPhan, ctPhieuDangKyHocPhan } from '@/db/schema';
import { eq, and, inArray } from 'drizzle-orm';

export const runtime = 'nodejs';

/**
 * Hủy đăng ký học phần cho sinh viên.
 * 
 * POST /api/huy-hoc-phan
 * Body: { maPhieu: string, danhSachMaMonHoc: string[] }
 */
export async function POST(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/huy-hoc-phan';
	const accessToken = request.cookies.get('access_token')?.value;
	const routeAccessController = getRouteAccessController();
	
	const accessResult = await routeAccessController.checkAccess(pathname, accessToken);
	if (!accessResult.allowed) {
		if (accessResult.reason === 'UNAUTHENTICATED') {
			return NextResponse.json({ message: 'Chưa đăng nhập', code: 'UNAUTHENTICATED' }, { status: 401 });
		}
		return NextResponse.json({ message: 'Không có quyền thực hiện thao tác này', code: 'INSUFFICIENT_PERMISSIONS' }, { status: 403 });
	}

	// 2. Lấy thông tin sinh viên
	const authService = getAuthService();
	const userResult = await authService.getMe(accessToken);
	if (!userResult.ok) {
		const mapped = authErrorToHttp(userResult.error);
		return NextResponse.json(mapped.body, { status: mapped.status });
	}

	const sinhVien = userResult.value.sinhVien;
	if (!sinhVien || !sinhVien.maSinhVien) {
		return NextResponse.json(
			{ message: 'Người dùng không phải là sinh viên hoặc thiếu mã sinh viên', code: 'MISSING_STUDENT_INFO' },
			{ status: 400 }
		);
	}

	// 3. Đọc và validate body
	let body: { maPhieu?: string; danhSachMaMonHoc?: string[] };
	try {
		body = await request.json();
	} catch {
		return NextResponse.json({ message: 'Body JSON không hợp lệ', code: 'INVALID_INPUT' }, { status: 400 });
	}

	const { maPhieu, danhSachMaMonHoc } = body;

	if (!maPhieu || !Array.isArray(danhSachMaMonHoc) || danhSachMaMonHoc.length === 0) {
		return NextResponse.json(
			{ message: 'Thiếu thông tin hủy đăng ký (maPhieu, danhSachMaMonHoc)', code: 'INVALID_INPUT' },
			{ status: 400 }
		);
	}

	// 3.1 Kiểm tra thời hạn đăng ký (HAN_DKHP)
	const hanDkhpStr = process.env.HAN_DKHP;
	if (hanDkhpStr) {
		const hanDkhp = new Date(hanDkhpStr);
		const now = new Date();
		if (now > hanDkhp) {
			return NextResponse.json(
				{ message: 'Đã hết hạn đăng ký/hủy học phần', code: 'REGISTRATION_DEADLINE_PASSED' },
				{ status: 400 }
			);
		}
	}

	// 3.2 Kiểm tra học kỳ và năm học từ biến môi trường
	const envMaHocKy = process.env.MAHOCKY;
	const envNamHoc = process.env.NAMHOC;

	if (!envMaHocKy || !envNamHoc) {
		return NextResponse.json(
			{ message: 'Cấu hình hệ thống lỗi: Thiếu MAHOCKY hoặc NAMHOC', code: 'SERVER_MISCONFIG' },
			{ status: 500 }
		);
	}

	const db = getDb();

	try {
		// 4. Kiểm tra quyền sở hữu phiếu và học kỳ/năm học
		const existingPhieu = await db.query.phieuDangKyHocPhan.findFirst({
			where: and(
				eq(phieuDangKyHocPhan.maPhieu, maPhieu),
				eq(phieuDangKyHocPhan.maSinhVien, sinhVien.maSinhVien),
				eq(phieuDangKyHocPhan.maHocKy, envMaHocKy),
				eq(phieuDangKyHocPhan.namHoc, parseInt(envNamHoc, 10))
			),
		});

		if (!existingPhieu) {
			return NextResponse.json(
				{ 
					message: 'Phiếu đăng ký không tồn tại, không thuộc về sinh viên hoặc không thuộc học kỳ hiện tại', 
					code: 'INVALID_PHIEU' 
				},
				{ status: 400 }
			);
		}

		// 5. Kiểm tra các môn học có trong chi tiết phiếu đăng ký
		const registeredCourses = await db.query.ctPhieuDangKyHocPhan.findMany({
			where: and(
				eq(ctPhieuDangKyHocPhan.maPhieu, maPhieu),
				inArray(ctPhieuDangKyHocPhan.maMonHoc, danhSachMaMonHoc)
			),
		});

		const registeredCourseIds = registeredCourses.map(c => c.maMonHoc);
		
		if (registeredCourseIds.length === 0) {
			return NextResponse.json(
				{ message: 'Không tìm thấy môn học nào đã đăng ký trong danh sách cung cấp', code: 'COURSES_NOT_REGISTERED' },
				{ status: 400 }
			);
		}

		// 6. Thực hiện xóa trong transaction (đảm bảo tính toàn vẹn)
		await db.transaction(async (tx) => {
			await tx.delete(ctPhieuDangKyHocPhan)
				.where(and(
					eq(ctPhieuDangKyHocPhan.maPhieu, maPhieu),
					inArray(ctPhieuDangKyHocPhan.maMonHoc, registeredCourseIds)
				));
		});

		return NextResponse.json({
			message: 'Hủy đăng ký học phần thành công',
			data: {
				maPhieu,
				cancelledCourses: registeredCourseIds
			}
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi hủy đăng ký học phần:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi thực hiện hủy đăng ký học phần', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

