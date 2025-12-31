import { NextResponse, type NextRequest } from 'next/server';
import { getAuthService, getRouteAccessController } from '@/app/auth/container';
import { authErrorToHttp } from '@/app/auth/services/JwtService';
import { getDb } from '@/app/db/drizzle';
import { phieuThuHocPhi } from '@/db/schema';
import { eq, and, SQL, gte, lte } from 'drizzle-orm';

export const runtime = 'nodejs';

/**
 * Lấy danh sách phiếu thu học phí.
 * 
 * GET /api/lay-phieu-thu-hoc-phi?maPhieuDangKyHocPhan=...
 */
export async function GET(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/lay-phieu-thu-hoc-phi';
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

	// 3. Lấy URL params
	const searchParams = request.nextUrl.searchParams;
	const maPhieuDangKyHocPhan = searchParams.get('maPhieuDangKyHocPhan');
	const ngayLapFrom = searchParams.get('ngayLapFrom');
	const ngayLapTo = searchParams.get('ngayLapTo');
	const soTienMin = searchParams.get('soTienMin');
	const soTienMax = searchParams.get('soTienMax');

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
		filters.push(eq(phieuThuHocPhi.maSinhVien, sinhVien.maSinhVien));
	}

	// Filter theo mã phiếu đăng ký học phần nếu có
	if (maPhieuDangKyHocPhan) {
		filters.push(eq(phieuThuHocPhi.maPhieuDangKyHocPhan, maPhieuDangKyHocPhan));
	}

	// Filter theo ngày lập (date range)
	// Date inputs are already in YYYY-MM-DD format
	if (ngayLapFrom) {
		// Validate date format (YYYY-MM-DD)
		if (/^\d{4}-\d{2}-\d{2}$/.test(ngayLapFrom)) {
			filters.push(gte(phieuThuHocPhi.ngayLap, ngayLapFrom));
		} else {
			console.warn('Invalid ngayLapFrom format:', ngayLapFrom);
		}
	}
	if (ngayLapTo) {
		// Validate date format (YYYY-MM-DD)
		if (/^\d{4}-\d{2}-\d{2}$/.test(ngayLapTo)) {
			filters.push(lte(phieuThuHocPhi.ngayLap, ngayLapTo));
		} else {
			console.warn('Invalid ngayLapTo format:', ngayLapTo);
		}
	}

	// Filter theo số tiền (amount range)
	if (soTienMin) {
		const minAmount = parseFloat(soTienMin);
		if (!isNaN(minAmount)) {
			filters.push(gte(phieuThuHocPhi.soTienThu, minAmount.toString()));
		}
	}
	if (soTienMax) {
		const maxAmount = parseFloat(soTienMax);
		if (!isNaN(maxAmount)) {
			filters.push(lte(phieuThuHocPhi.soTienThu, maxAmount.toString()));
		}
	}

	const db = getDb();

	try {
		// 5. Truy vấn danh sách phiếu thu
		const paymentReceipts = await db.query.phieuThuHocPhi.findMany({
			where: filters.length > 0 ? and(...filters) : undefined,
			orderBy: (p, { desc }) => [desc(p.ngayLap)]
		});

		// Helper to parse PostgreSQL MONEY type
		const parseMoney = (val: string | number | null | undefined): number => {
			if (val === null || val === undefined) return 0;
			if (typeof val === 'number') return val;
			return parseFloat(val.replace(/[^0-9.-]+/g, "")) || 0;
		};

		// 6. Trả về kết quả
		// Chuyển đổi soTienThu từ string (Drizzle numeric) sang number
		const result = paymentReceipts.map(receipt => ({
			...receipt,
			soTienThu: parseMoney(receipt.soTienThu)
		}));

		return NextResponse.json(result, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi lấy danh sách phiếu thu học phí:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi lấy danh sách phiếu thu học phí', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

