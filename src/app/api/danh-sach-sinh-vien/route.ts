import { NextResponse, type NextRequest } from 'next/server';
import { getRouteAccessController } from '@/app/auth/container';
import { getDb } from '@/app/db/drizzle';
import { sinhVien, nguoiDung } from '@/db/schema';
import { and, ilike, eq, asc, desc, SQL } from 'drizzle-orm';

export const runtime = 'nodejs';

/**
 * Lấy danh sách sinh viên với bộ lọc và sắp xếp.
 * 
 * GET /api/danh-sach-sinh-vien
 * Query params:
 *   - maSinhVien: lọc theo mã sinh viên (tìm kiếm gần đúng)
 *   - hoTen: lọc theo họ tên (tìm kiếm gần đúng)
 *   - maNganh: lọc theo mã ngành (chính xác)
 *   - maDoiTuong: lọc theo mã đối tượng (chính xác)
 *   - sortBy: trường sắp xếp (maSinhVien, hoTen, maNganh)
 *   - order: thứ tự sắp xếp (asc, desc)
 */
export async function GET(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/danh-sach-sinh-vien';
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
	const maSinhVienParam = searchParams.get('maSinhVien')?.trim();
	const hoTenParam = searchParams.get('hoTen')?.trim();
	const maNganhParam = searchParams.get('maNganh')?.trim();
	const maDoiTuongParam = searchParams.get('maDoiTuong')?.trim();
	const sortByParam = searchParams.get('sortBy') || 'maSinhVien';
	const orderParam = searchParams.get('order') || 'asc';

	const db = getDb();

	try {
		// 3. Xây dựng filter conditions
		const filters: SQL[] = [];

		if (maSinhVienParam) {
			filters.push(ilike(sinhVien.maSinhVien, `%${maSinhVienParam}%`));
		}

		if (hoTenParam) {
			filters.push(ilike(nguoiDung.hoTen, `%${hoTenParam}%`));
		}

		if (maNganhParam) {
			filters.push(eq(sinhVien.maNganh, maNganhParam));
		}

		if (maDoiTuongParam) {
			filters.push(eq(sinhVien.maDoiTuong, maDoiTuongParam));
		}

		// 4. Xác định orderBy
		const orderFn = orderParam === 'desc' ? desc : asc;
		let orderByColumn;
		switch (sortByParam) {
			case 'hoTen':
				orderByColumn = orderFn(nguoiDung.hoTen);
				break;
			case 'maNganh':
				orderByColumn = orderFn(sinhVien.maNganh);
				break;
			case 'maSinhVien':
			default:
				orderByColumn = orderFn(sinhVien.maSinhVien);
				break;
		}

		// 5. Query sinh viên với các relation
		const students = await db.query.sinhVien.findMany({
			where: filters.length > 0 ? and(...filters) : undefined,
			orderBy: orderByColumn,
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

		// 6. Format dữ liệu trả về
		const result = students.map((student) => ({
			maSinhVien: student.maSinhVien,
			maNguoiDung: student.maNguoiDung,
			hoTen: student.nguoiDung?.hoTen ?? '',
			gioiTinh: student.nguoiDung?.gioiTinh ?? 0,
			tenDangNhap: student.nguoiDung?.tenDangNhap ?? '',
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
		}));

		return NextResponse.json({
			message: 'Lấy danh sách sinh viên thành công',
			data: result,
			total: result.length,
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi lấy danh sách sinh viên:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi lấy danh sách sinh viên', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

