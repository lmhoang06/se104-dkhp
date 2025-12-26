import { NextResponse, type NextRequest } from 'next/server';
import { getRouteAccessController } from '@/app/auth/container';
import { getDb } from '@/app/db/drizzle';
import { nguoiDung, sinhVien, nganh, doiTuong, xaPhuong } from '@/db/schema';
import { eq } from 'drizzle-orm';

export const runtime = 'nodejs';

/**
 * Cập nhật thông tin sinh viên.
 * 
 * PUT /api/cap-nhat-sinh-vien
 * Body: { maSinhVien, hoTen?, gioiTinh?, maNganh?, maDoiTuong?, maXaPhuongQueQuan? }
 */
export async function PUT(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/cap-nhat-sinh-vien';
	const accessToken = request.cookies.get('access_token')?.value;
	const routeAccessController = getRouteAccessController();

	const accessResult = await routeAccessController.checkAccess(pathname, accessToken);
	if (!accessResult.allowed) {
		if (accessResult.reason === 'UNAUTHENTICATED') {
			return NextResponse.json({ message: 'Chưa đăng nhập', code: 'UNAUTHENTICATED' }, { status: 401 });
		}
		return NextResponse.json({ message: 'Không có quyền thực hiện thao tác này', code: 'INSUFFICIENT_PERMISSIONS' }, { status: 403 });
	}

	// 2. Đọc và validate body
	let body: {
		maSinhVien?: string;
		hoTen?: string;
		gioiTinh?: number;
		maNganh?: string;
		maDoiTuong?: string | null;
		maXaPhuongQueQuan?: string;
	};

	try {
		body = await request.json();
	} catch {
		return NextResponse.json({ message: 'Body JSON không hợp lệ', code: 'INVALID_INPUT' }, { status: 400 });
	}

	const { maSinhVien: maSinhVienParam, hoTen, gioiTinh, maNganh: maNganhParam, maDoiTuong: maDoiTuongParam, maXaPhuongQueQuan } = body;

	// Validate required maSinhVien
	if (typeof maSinhVienParam !== 'string' || maSinhVienParam.trim() === '') {
		return NextResponse.json(
			{ message: 'Thiếu mã sinh viên', code: 'MISSING_MA_SINH_VIEN' },
			{ status: 400 }
		);
	}

	// Validate gioiTinh if provided
	if (gioiTinh !== undefined && (typeof gioiTinh !== 'number' || ![0, 1, 2].includes(gioiTinh))) {
		return NextResponse.json(
			{ message: 'Giới tính không hợp lệ (phải là 0, 1, hoặc 2)', code: 'INVALID_GIOI_TINH' },
			{ status: 400 }
		);
	}

	const db = getDb();

	try {
		// 3. Tìm sinh viên hiện tại
		const existingStudent = await db.query.sinhVien.findFirst({
			where: eq(sinhVien.maSinhVien, maSinhVienParam),
			with: {
				nguoiDung: true,
			},
		});

		if (!existingStudent) {
			return NextResponse.json(
				{ message: `Không tìm thấy sinh viên với mã '${maSinhVienParam}'`, code: 'STUDENT_NOT_FOUND' },
				{ status: 404 }
			);
		}

		// 4. Validate foreign keys if provided
		if (maNganhParam) {
			const validNganh = await db.query.nganh.findFirst({ where: eq(nganh.maNganh, maNganhParam) });
			if (!validNganh) {
				return NextResponse.json({ message: `Mã ngành '${maNganhParam}' không tồn tại`, code: 'INVALID_NGANH' }, { status: 400 });
			}
		}

		if (maXaPhuongQueQuan) {
			const validXaPhuong = await db.query.xaPhuong.findFirst({ where: eq(xaPhuong.maXaPhuong, maXaPhuongQueQuan) });
			if (!validXaPhuong) {
				return NextResponse.json({ message: `Mã xã/phường '${maXaPhuongQueQuan}' không tồn tại`, code: 'INVALID_XA_PHUONG' }, { status: 400 });
			}
		}

		if (maDoiTuongParam !== undefined && maDoiTuongParam !== null) {
			const validDoiTuong = await db.query.doiTuong.findFirst({ where: eq(doiTuong.maDoiTuong, maDoiTuongParam) });
			if (!validDoiTuong) {
				return NextResponse.json({ message: `Mã đối tượng '${maDoiTuongParam}' không tồn tại`, code: 'INVALID_DOI_TUONG' }, { status: 400 });
			}
		}

		// 5. Cập nhật trong transaction
		await db.transaction(async (tx) => {
			// Update NguoiDung nếu có thay đổi
			const nguoiDungUpdates: { hoTen?: string; gioiTinh?: number } = {};
			if (hoTen !== undefined && hoTen.trim() !== '') {
				nguoiDungUpdates.hoTen = hoTen.trim();
			}
			if (gioiTinh !== undefined) {
				nguoiDungUpdates.gioiTinh = gioiTinh;
			}

			if (Object.keys(nguoiDungUpdates).length > 0) {
				await tx.update(nguoiDung)
					.set(nguoiDungUpdates)
					.where(eq(nguoiDung.maNguoiDung, existingStudent.maNguoiDung));
			}

			// Update SinhVien nếu có thay đổi
			const sinhVienUpdates: { maNganh?: string; maDoiTuong?: string | null; maXaPhuongQueQuan?: string } = {};
			if (maNganhParam !== undefined && maNganhParam.trim() !== '') {
				sinhVienUpdates.maNganh = maNganhParam.trim();
			}
			if (maDoiTuongParam !== undefined) {
				sinhVienUpdates.maDoiTuong = maDoiTuongParam;
			}
			if (maXaPhuongQueQuan !== undefined && maXaPhuongQueQuan.trim() !== '') {
				sinhVienUpdates.maXaPhuongQueQuan = maXaPhuongQueQuan.trim();
			}

			if (Object.keys(sinhVienUpdates).length > 0) {
				await tx.update(sinhVien)
					.set(sinhVienUpdates)
					.where(eq(sinhVien.maSinhVien, maSinhVienParam));
			}
		});

		return NextResponse.json({
			message: 'Cập nhật thông tin sinh viên thành công',
			data: { maSinhVien: maSinhVienParam },
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi cập nhật sinh viên:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi cập nhật sinh viên', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

