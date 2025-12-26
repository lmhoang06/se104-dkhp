import { NextResponse, type NextRequest } from 'next/server';
import { getRouteAccessController } from '@/app/auth/container';
import { getDb } from '@/app/db/drizzle';
import { sinhVien } from '@/db/schema';
import { eq } from 'drizzle-orm';

export const runtime = 'nodejs';

/**
 * Lấy thông tin chi tiết của một sinh viên.
 * 
 * GET /api/sinh-vien/[maSinhVien]
 */
export async function GET(
	request: NextRequest,
	{ params }: { params: Promise<{ maSinhVien: string }> }
) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/sinh-vien';
	const accessToken = request.cookies.get('access_token')?.value;
	const routeAccessController = getRouteAccessController();

	const accessResult = await routeAccessController.checkAccess(pathname, accessToken);
	if (!accessResult.allowed) {
		if (accessResult.reason === 'UNAUTHENTICATED') {
			return NextResponse.json({ message: 'Chưa đăng nhập', code: 'UNAUTHENTICATED' }, { status: 401 });
		}
		return NextResponse.json({ message: 'Không có quyền thực hiện thao tác này', code: 'INSUFFICIENT_PERMISSIONS' }, { status: 403 });
	}

	// 2. Lấy mã sinh viên từ params
	const { maSinhVien: maSinhVienParam } = await params;

	if (!maSinhVienParam || maSinhVienParam.trim() === '') {
		return NextResponse.json(
			{ message: 'Thiếu mã sinh viên', code: 'MISSING_MA_SINH_VIEN' },
			{ status: 400 }
		);
	}

	const db = getDb();

	try {
		// 3. Query sinh viên với các relation
		const student = await db.query.sinhVien.findFirst({
			where: eq(sinhVien.maSinhVien, maSinhVienParam),
			with: {
				nguoiDung: true,
				nganh: {
					with: {
						khoa: true,
					},
				},
				doiTuong: true,
				xaPhuongQueQuan: {
					with: {
						tinhThanh: true,
					},
				},
			},
		});

		if (!student) {
			return NextResponse.json(
				{ message: `Không tìm thấy sinh viên với mã '${maSinhVienParam}'`, code: 'STUDENT_NOT_FOUND' },
				{ status: 404 }
			);
		}

		// 4. Format dữ liệu trả về
		const result = {
			maSinhVien: student.maSinhVien,
			maNguoiDung: student.maNguoiDung,
			hoTen: student.nguoiDung?.hoTen ?? '',
			gioiTinh: student.nguoiDung?.gioiTinh ?? 0,
			tenDangNhap: student.nguoiDung?.tenDangNhap ?? '',
			maVaiTro: student.nguoiDung?.maVaiTro ?? '',
			maNganh: student.maNganh,
			maDoiTuong: student.maDoiTuong,
			maXaPhuongQueQuan: student.maXaPhuongQueQuan,
			nganh: student.nganh ? {
				maNganh: student.nganh.maNganh,
				tenNganh: student.nganh.tenNganh,
				khoa: student.nganh.khoa ? {
					maKhoa: student.nganh.khoa.maKhoa,
					tenKhoa: student.nganh.khoa.tenKhoa,
				} : null,
			} : null,
			doiTuong: student.doiTuong ? {
				maDoiTuong: student.doiTuong.maDoiTuong,
				tenDoiTuong: student.doiTuong.tenDoiTuong,
				tiLeGiamHocPhi: student.doiTuong.tiLeGiamHocPhi,
			} : null,
			xaPhuongQueQuan: student.xaPhuongQueQuan ? {
				maXaPhuong: student.xaPhuongQueQuan.maXaPhuong,
				tenXaPhuong: student.xaPhuongQueQuan.tenXaPhuong,
				tinhThanh: student.xaPhuongQueQuan.tinhThanh ? {
					maTinhThanh: student.xaPhuongQueQuan.tinhThanh.maTinhThanh,
					tenTinhThanh: student.xaPhuongQueQuan.tinhThanh.tenTinhThanh,
				} : null,
			} : null,
		};

		return NextResponse.json({
			message: 'Lấy thông tin sinh viên thành công',
			data: result,
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi lấy thông tin sinh viên:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi lấy thông tin sinh viên', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

