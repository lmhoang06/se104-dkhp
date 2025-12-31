import { NextResponse, type NextRequest } from 'next/server';
import { getAuthService, getRouteAccessController } from '@/app/auth/container';
import { authErrorToHttp } from '@/app/auth/services/JwtService';
import { getDb } from '@/app/db/drizzle';
import { phieuDangKyHocPhan } from '@/db/schema';
import { eq, and, SQL } from 'drizzle-orm';
import { fetchThamSo } from '@/app/api/utils/tham-so';

export const runtime = 'nodejs';

/**
 * Lấy danh sách phiếu đăng ký học phần.
 * 
 * GET /api/lay-phieu-dang-ky-hoc-phan?maPhieu=...&maHocKy=...&namHoc=...
 */
export async function GET(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/lay-phieu-dang-ky-hoc-phan';
	const accessToken = request.cookies.get('access_token')?.value;
	const routeAccessController = getRouteAccessController();
	
	const accessResult = await routeAccessController.checkAccess(pathname, accessToken);
	if (!accessResult.allowed) {
		if (accessResult.reason === 'UNAUTHENTICATED') {
			return NextResponse.json({ message: 'Chưa đăng nhập', code: 'UNAUTHENTICATED' }, { status: 401 });
		}
		return NextResponse.json({ message: 'Không có quyền thực hiện thao tác này', code: 'INSUFFICIENT_PERMISSIONS' }, { status: 403 });
	}

	// 2. Lấy thông tin người dùng hiện tại
	const authService = getAuthService();
	const userResult = await authService.getMe(accessToken);
	if (!userResult.ok) {
		const mapped = authErrorToHttp(userResult.error);
		return NextResponse.json(mapped.body, { status: mapped.status });
	}

	const { thongTinCoBan, sinhVien } = userResult.value;

	// 3. Lấy và parse URL params
	const searchParams = request.nextUrl.searchParams;
	const maPhieu = searchParams.get('maPhieu');
	const maHocKy = searchParams.get('maHocKy');
	// Note: namHoc is no longer a field in PHIEUDANGKYHOCPHAN, it comes from hocKy relation

	// 4. Xây dựng filter
	const filters: SQL[] = [];

	// Nếu là SINHVIEN, chỉ cho phép xem phiếu của chính mình
	if (thongTinCoBan.maVaiTro === 'SINHVIEN') {
		if (!sinhVien?.maSinhVien) {
			return NextResponse.json(
				{ message: 'Không tìm thấy thông tin sinh viên cho tài khoản này', code: 'MISSING_STUDENT_INFO' },
				{ status: 400 }
			);
		}
		filters.push(eq(phieuDangKyHocPhan.maSinhVien, sinhVien.maSinhVien));
	}

	// Filter theo URL params nếu có (PHIEUDANGKYHOCPHAN no longer has NamHoc field)
	if (maPhieu) filters.push(eq(phieuDangKyHocPhan.maPhieu, maPhieu));
	if (maHocKy) filters.push(eq(phieuDangKyHocPhan.maHocKy, maHocKy));

	const db = getDb();

	try {
		// 5. Truy vấn danh sách phiếu và chi tiết (include hocKy relation to get namHoc)
		const phieuListRaw = await db.query.phieuDangKyHocPhan.findMany({
			where: filters.length > 0 ? and(...filters) : undefined,
			with: {
				ctPhieuDangKyHocPhan: {
					with: {
						monHoc: true
					}
				},
				hocKy: true // Include hocKy to get namHoc
			},
			orderBy: (phieu, { desc }) => [desc(phieu.ngayLap)]
		});

		// 6. Transform data to flatten namHoc from hocKy relation
		const phieuList = phieuListRaw.map((phieu) => {
			const { hocKy, ...phieuWithoutHocKy } = phieu;
			if (!hocKy) {
				console.warn(`Warning: Phieu ${phieu.maPhieu} has maHocKy ${phieu.maHocKy} but hocKy relation is missing. This indicates a data integrity issue.`);
			}
			return {
				...phieuWithoutHocKy,
				namHoc: hocKy?.namHoc ?? null, // Flatten namHoc from hocKy relation
			};
		});

		// 7. Lấy cấu hình hệ thống từ thamso
		const thamSo = await fetchThamSo(['maHocKyHienTai', 'namHocHienTai', 'ngayBatDauDKHP', 'ngayKetThucDKHP']);

		// 8. Trả về kết quả kèm cấu hình hệ thống
		return NextResponse.json({ 
			data: phieuList,
			config: {
				maHocKy: thamSo.MaHocKyHienTai ?? null,
				namHoc: thamSo.NamHocHienTai ?? null,
				ngayBatDauDKHP: thamSo.NgayBatDauDKHP ?? null,
				ngayKetThucDKHP: thamSo.NgayKetThucDKHP ?? null
			}
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi lấy danh sách phiếu đăng ký học phần:', error);
		if (error instanceof Error && error.message.includes('Không tìm thấy tham số hệ thống')) {
			return NextResponse.json(
				{ message: error.message, code: 'SERVER_MISCONFIG' },
				{ status: 500 }
			);
		}
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi lấy danh sách phiếu đăng ký học phần', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

