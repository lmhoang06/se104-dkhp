import { NextResponse, type NextRequest } from 'next/server';
import { getAuthService, getRouteAccessController } from '@/app/auth/container';
import { authErrorToHttp } from '@/app/auth/services/JwtService';
import { getDb } from '@/app/db/drizzle';
import { phieuDangKyHocPhan, ctPhieuDangKyHocPhan } from '@/db/schema';
import { eq, and, inArray } from 'drizzle-orm';
import { fetchThamSo } from '@/app/api/utils/tham-so';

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

	try {
		// 3.1 Lấy thamso và kiểm tra thời hạn đăng ký (period-based)
		const thamSo = await fetchThamSo(['maHocKyHienTai', 'namHocHienTai', 'ngayBatDauDKHP', 'ngayKetThucDKHP']);
		
		const envMaHocKy = thamSo.MaHocKyHienTai;
		const envNamHoc = thamSo.NamHocHienTai;

		if (!envMaHocKy || envNamHoc === undefined) {
			return NextResponse.json(
				{ message: 'Cấu hình hệ thống lỗi: Thiếu MaHocKyHienTai hoặc NamHocHienTai', code: 'SERVER_MISCONFIG' },
				{ status: 500 }
			);
		}

		// 3.2 Kiểm tra thời gian đăng ký học phần (period-based)
		const ngayBatDau = thamSo.NgayBatDauDKHP;
		const ngayKetThuc = thamSo.NgayKetThucDKHP;
		
		if (ngayBatDau || ngayKetThuc) {
			const now = new Date();
			const todayDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
			
			// Check start date
			if (ngayBatDau) {
				const startDate = new Date(ngayBatDau);
				const startDateOnly = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
				
				if (todayDate < startDateOnly) {
					return NextResponse.json(
						{ 
							message: `Chưa đến thời gian đăng ký/hủy học phần. Thời gian bắt đầu từ ${startDateOnly.toLocaleDateString('vi-VN')}`, 
							code: 'REGISTRATION_NOT_STARTED' 
						},
						{ status: 400 }
					);
				}
			}
			
			// Check end date
			if (ngayKetThuc) {
				const endDate = new Date(ngayKetThuc);
				const endDateOnly = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());
				
				if (todayDate > endDateOnly) {
					return NextResponse.json(
						{ 
							message: `Đã hết hạn đăng ký/hủy học phần. Thời gian kết thúc vào ${endDateOnly.toLocaleDateString('vi-VN')}`, 
							code: 'REGISTRATION_DEADLINE_PASSED' 
						},
						{ status: 400 }
					);
				}
			}
		}

		const db = getDb();

		// 4. Kiểm tra quyền sở hữu phiếu và học kỳ (PHIEUDANGKYHOCPHAN no longer has NamHoc field)
		const existingPhieu = await db.query.phieuDangKyHocPhan.findFirst({
			where: and(
				eq(phieuDangKyHocPhan.maPhieu, maPhieu),
				eq(phieuDangKyHocPhan.maSinhVien, sinhVien.maSinhVien),
				eq(phieuDangKyHocPhan.maHocKy, envMaHocKy)
			),
			with: {
				hocKy: true // Include hocKy to verify namHoc if needed
			}
		});

		// Verify namHoc matches if hocKy relation is available
		if (existingPhieu?.hocKy && existingPhieu.hocKy.namHoc !== envNamHoc) {
			return NextResponse.json(
				{ 
					message: 'Phiếu đăng ký không thuộc học kỳ hiện tại', 
					code: 'INVALID_PHIEU' 
				},
				{ status: 400 }
			);
		}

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
		if (error instanceof Error && error.message.includes('Không tìm thấy tham số hệ thống')) {
			return NextResponse.json(
				{ message: error.message, code: 'SERVER_MISCONFIG' },
				{ status: 500 }
			);
		}
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi thực hiện hủy đăng ký học phần', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

