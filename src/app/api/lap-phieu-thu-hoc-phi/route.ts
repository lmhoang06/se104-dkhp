import { NextResponse, type NextRequest } from 'next/server';
import { getAuthService, getRouteAccessController } from '@/app/auth/container';
import { authErrorToHttp } from '@/app/auth/services/JwtService';
import { getDb } from '@/app/db/drizzle';
import { phieuThuHocPhi, phieuDangKyHocPhan } from '@/db/schema';
import { eq, and } from 'drizzle-orm';

export const runtime = 'nodejs';

/**
 * Lập phiếu thu học phí.
 * 
 * POST /api/lap-phieu-thu-hoc-phi
 * Body: { maPhieuDangKyHocPhan: string, soTienThu: number }
 */
export async function POST(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/lap-phieu-thu-hoc-phi';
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
	let body: { maPhieuDangKyHocPhan?: string; soTienThu?: number };
	try {
		body = await request.json();
	} catch {
		return NextResponse.json({ message: 'Body JSON không hợp lệ', code: 'INVALID_INPUT' }, { status: 400 });
	}

	const { maPhieuDangKyHocPhan: maPhieuDKHP, soTienThu } = body;

	if (!maPhieuDKHP || typeof maPhieuDKHP !== 'string') {
		return NextResponse.json(
			{ message: 'Thiếu hoặc sai định dạng maPhieuDangKyHocPhan', code: 'INVALID_INPUT' },
			{ status: 400 }
		);
	}

	if (soTienThu === undefined || typeof soTienThu !== 'number' || soTienThu <= 0) {
		return NextResponse.json(
			{ message: 'soTienThu phải là số lớn hơn 0', code: 'INVALID_INPUT' },
			{ status: 400 }
		);
	}

	const db = getDb();

	try {
		// 4. Kiểm tra phiếu đăng ký học phần có tồn tại và thuộc về sinh viên hiện tại
		const existingPhieu = await db.query.phieuDangKyHocPhan.findFirst({
			where: and(
				eq(phieuDangKyHocPhan.maPhieu, maPhieuDKHP),
				eq(phieuDangKyHocPhan.maSinhVien, sinhVien.maSinhVien)
			),
		});

		if (!existingPhieu) {
			return NextResponse.json(
				{ message: 'Phiếu đăng ký học phần không tồn tại hoặc không thuộc về sinh viên này', code: 'NOT_FOUND' },
				{ status: 404 }
			);
		}

		// 5. Insert phiếu thu học phí - maPhieu và ngayLap do DB trigger tự sinh
		const [inserted] = await db.insert(phieuThuHocPhi).values({
			maPhieuDangKyHocPhan: maPhieuDKHP,
			maSinhVien: sinhVien.maSinhVien,
			soTienThu: soTienThu.toString(),
		}).returning();

		return NextResponse.json({
			message: 'Lập phiếu thu học phí thành công',
			data: inserted
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi lập phiếu thu học phí:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi lập phiếu thu học phí', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

