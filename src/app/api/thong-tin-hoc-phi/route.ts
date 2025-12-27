import { NextResponse, type NextRequest } from 'next/server';
import { getAuthService, getRouteAccessController } from '@/app/auth/container';
import { authErrorToHttp } from '@/app/auth/services/JwtService';
import { getDb } from '@/app/db/drizzle';
import { phieuDangKyHocPhan } from '@/db/schema';
import { eq, and, SQL } from 'drizzle-orm';

export const runtime = 'nodejs';

/**
 * Lấy thông tin học phí của các phiếu đăng ký học phần.
 * 
 * GET /api/thong-tin-hoc-phi?maPhieuDangKyHocPhan=...
 */
export async function GET(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/thong-tin-hoc-phi';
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

	const { thongTinCoBan, sinhVien: currentSinhVien } = userResult.value;

	// 3. Lấy URL params
	const searchParams = request.nextUrl.searchParams;
	const maPhieuDangKyHocPhanParam = searchParams.get('maPhieuDangKyHocPhan');

	// 4. Xây dựng filter
	const filters: SQL[] = [];
	if (thongTinCoBan.maVaiTro === 'SINHVIEN') {
		if (!currentSinhVien?.maSinhVien) {
			return NextResponse.json(
				{ message: 'Không tìm thấy thông tin sinh viên cho tài khoản này', code: 'MISSING_STUDENT_INFO' },
				{ status: 400 }
			);
		}
		filters.push(eq(phieuDangKyHocPhan.maSinhVien, currentSinhVien.maSinhVien));
	}

	if (maPhieuDangKyHocPhanParam) {
		filters.push(eq(phieuDangKyHocPhan.maPhieu, maPhieuDangKyHocPhanParam));
	}

	const db = getDb();

	// Helper to parse PostgreSQL MONEY type
	const parseMoney = (val: string | number | null | undefined): number => {
		if (val === null || val === undefined) return 0;
		if (typeof val === 'number') return val;
		return parseFloat(String(val).replace(/[^0-9.-]+/g, "")) || 0;
	};

	try {
		// 5. Lấy danh sách loại môn học để xây dựng lookup map
		const loaiMonHocList = await db.query.loaiMonHoc.findMany();
		const giaLookup: Record<string, number> = {};
		
		for (const loai of loaiMonHocList) {
			giaLookup[loai.maLoaiMonHoc] = parseMoney(loai.giaMotTinChi);
		}

		// 6. Truy vấn dữ liệu
		const records = await db.query.phieuDangKyHocPhan.findMany({
			where: filters.length > 0 ? and(...filters) : undefined,
			with: {
				ctPhieuDangKyHocPhan: {
					with: {
						monHoc: {
							with: {
								loaiMonHoc: true
							}
						}
					}
				},
				phieuThuHocPhi: true,
				sinhVien: {
					with: {
						doiTuong: true
					}
				}
			}
		});

		// 7. Tính toán các trường tài chính
		const result = records.map((record) => {
			// SoTienDangKy
			const soTienDangKy = record.ctPhieuDangKyHocPhan.reduce((sum, ct) => {
				const maLoaiMonHoc = ct.monHoc.maLoaiMonHoc;
				const gia = giaLookup[maLoaiMonHoc];
				if (gia === undefined) {
					console.error(`Không tìm thấy giá tín chỉ cho loại môn học '${maLoaiMonHoc}'`);
					return sum;
				}
				return sum + (ct.soTinChi * gia);
			}, 0);

			// SoTienPhaiDong
			const tiLeGiam = record.sinhVien?.doiTuong?.tiLeGiamHocPhi ?? 0;
			const soTienPhaiDong = soTienDangKy * (100 - tiLeGiam) / 100;

			// SoTienDaDong
			const soTienDaDong = record.phieuThuHocPhi.reduce((sum, p) => {
				return sum + parseMoney(p.soTienThu);
			}, 0);

			// SoTienConLai
			const soTienConLai = soTienPhaiDong - soTienDaDong;

			return {
				...record,
				SoTienDangKy: soTienDangKy,
				SoTienPhaiDong: soTienPhaiDong,
				SoTienConLai: soTienConLai
			};
		});

		return NextResponse.json(result, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi lấy thông tin học phí:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi lấy thông tin học phí', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

