import { NextResponse, type NextRequest } from 'next/server';
import { getRouteAccessController } from '@/app/auth/container';
import { getDb } from '@/app/db/drizzle';
import { baoCaoThuHocPhi, ctBaoCaoThuHocPhi, phieuDangKyHocPhan, hocKyTrongNam } from '@/db/schema';
import { eq, and, desc, inArray, sql } from 'drizzle-orm';

export const runtime = 'nodejs';

// Helper to parse PostgreSQL MONEY type
const parseMoney = (val: string | number | null | undefined): number => {
	if (val === null || val === undefined) return 0;
	if (typeof val === 'number') return val;
	return parseFloat(String(val).replace(/[^0-9.-]+/g, "")) || 0;
};

/**
 * Lấy danh sách báo cáo thu học phí.
 * 
 * GET /api/bao-cao-thu-hoc-phi
 * Query params:
 *   - maHocKy: lọc theo mã học kỳ
 *   - namHoc: lọc theo năm học
 *   - maBaoCao: lấy chi tiết một báo cáo cụ thể
 *   - sortField: sắp xếp theo trường (maSinhVien, soTienDangKy, soTienPhaiDong, soTienConLai)
 *   - sortOrder: thứ tự sắp xếp (asc, desc)
 *   - filterMaSinhVien: lọc theo mã sinh viên
 */
export async function GET(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/bao-cao-thu-hoc-phi';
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
	const maBaoCaoParam = searchParams.get('maBaoCao')?.trim();
	const maHocKyParam = searchParams.get('maHocKy')?.trim();
	const namHocParam = searchParams.get('namHoc')?.trim();
	const sortFieldParam = searchParams.get('sortField')?.trim();
	const sortOrderParam = searchParams.get('sortOrder')?.trim() || 'asc';
	const filterMaSinhVienParam = searchParams.get('filterMaSinhVien')?.trim();

	const db = getDb();

	try {
		// 4. Nếu có maBaoCao, trả về chi tiết báo cáo
		if (maBaoCaoParam) {
			const baoCao = await db.query.baoCaoThuHocPhi.findFirst({
				where: eq(baoCaoThuHocPhi.maBaoCao, maBaoCaoParam),
				with: {
					ctBaoCaoThuHocPhi: {
						with: {
							sinhVien: true,
						},
					},
				},
			});

			if (!baoCao) {
				return NextResponse.json(
					{ message: `Không tìm thấy báo cáo với mã '${maBaoCaoParam}'`, code: 'BAO_CAO_NOT_FOUND' },
					{ status: 404 }
				);
			}

			// Apply filters
			let details = baoCao.ctBaoCaoThuHocPhi.map((ct) => ({
				maSinhVien: ct.maSinhVien,
				soTienDangKy: parseMoney(ct.soTienDangKy),
				soTienPhaiDong: parseMoney(ct.soTienPhaiDong),
				soTienConLai: parseMoney(ct.soTienConLai),
			}));

			if (filterMaSinhVienParam) {
				details = details.filter((d) =>
					d.maSinhVien.toLowerCase().includes(filterMaSinhVienParam.toLowerCase())
				);
			}

			// Apply sorting
			const sortField = sortFieldParam || 'maSinhVien';
			const sortOrder = sortOrderParam === 'desc' ? 'desc' : 'asc';

			details.sort((a, b) => {
				let aVal: string | number;
				let bVal: string | number;

				if (sortField === 'soTienDangKy') {
					aVal = a.soTienDangKy;
					bVal = b.soTienDangKy;
				} else if (sortField === 'soTienPhaiDong') {
					aVal = a.soTienPhaiDong;
					bVal = b.soTienPhaiDong;
				} else if (sortField === 'soTienConLai') {
					aVal = a.soTienConLai;
					bVal = b.soTienConLai;
				} else {
					aVal = a.maSinhVien;
					bVal = b.maSinhVien;
				}

				if (typeof aVal === 'number' && typeof bVal === 'number') {
					return sortOrder === 'asc' ? aVal - bVal : bVal - aVal;
				}

				const compare = String(aVal).localeCompare(String(bVal));
				return sortOrder === 'asc' ? compare : -compare;
			});

			// Calculate totals
			const tongSoTienDangKy = details.reduce((sum, d) => sum + d.soTienDangKy, 0);
			const tongSoTienPhaiDong = details.reduce((sum, d) => sum + d.soTienPhaiDong, 0);
			const tongSoTienConLai = details.reduce((sum, d) => sum + d.soTienConLai, 0);

			// Get namHoc from hocKy relation
			const hocKy = await db.query.hocKyTrongNam.findFirst({
				where: eq(hocKyTrongNam.maHocKy, baoCao.maHocKy),
			});

			return NextResponse.json({
				message: 'Lấy chi tiết báo cáo thành công',
				data: {
					maBaoCao: baoCao.maBaoCao,
					maHocKy: baoCao.maHocKy,
					namHoc: hocKy?.namHoc ?? null, // Get from hocKy relation
					chiTiet: details,
					tongSoTienDangKy,
					tongSoTienPhaiDong,
					tongSoTienConLai,
				},
			}, { status: 200 });
		}

		// 5. Lấy danh sách báo cáo
		const filters: ReturnType<typeof eq>[] = [];

		if (maHocKyParam) {
			filters.push(eq(baoCaoThuHocPhi.maHocKy, maHocKyParam));
		}

		// Note: namHoc is no longer a field in BAOCAO_THUHOCPHI
		// If namHocParam is provided, we need to filter by finding hocKy with matching namHoc first
		let hocKyWithNamHoc: string[] | undefined;
		if (namHocParam) {
			const namHoc = parseInt(namHocParam, 10);
			if (!isNaN(namHoc)) {
				const hocKyList = await db.query.hocKyTrongNam.findMany({
					where: eq(hocKyTrongNam.namHoc, namHoc),
				});
				hocKyWithNamHoc = hocKyList.map(h => h.maHocKy);
				if (hocKyWithNamHoc.length > 0) {
					// Filter by maHocKy that match the namHoc
					filters.push(inArray(baoCaoThuHocPhi.maHocKy, hocKyWithNamHoc));
				} else {
					// No hocKy found with this namHoc, return empty result
					return NextResponse.json({
						message: 'Lấy danh sách báo cáo thành công',
						data: [],
					}, { status: 200 });
				}
			}
		}

		const reports = await db.query.baoCaoThuHocPhi.findMany({
			where: filters.length > 0 ? and(...filters) : undefined,
			with: {
				hocKy: true, // Include hocKy to get namHoc
			},
			orderBy: [desc(baoCaoThuHocPhi.maHocKy)],
		});

		const result = reports.map((report) => ({
			maBaoCao: report.maBaoCao,
			maHocKy: report.maHocKy,
			namHoc: report.hocKy?.namHoc ?? null, // Get namHoc from hocKy relation
		}));

		return NextResponse.json({
			message: 'Lấy danh sách báo cáo thành công',
			data: result,
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi lấy báo cáo thu học phí:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi lấy báo cáo thu học phí', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

/**
 * Tạo báo cáo thu học phí mới.
 * 
 * POST /api/bao-cao-thu-hoc-phi
 * Body: { maHocKy: string, namHoc: number }
 */
export async function POST(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/bao-cao-thu-hoc-phi';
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
		let body: { maHocKy?: string };
		try {
			body = await request.json();
		} catch {
			return NextResponse.json({ message: 'Body JSON không hợp lệ', code: 'INVALID_INPUT' }, { status: 400 });
		}

		const { maHocKy: maHocKyBody } = body;

		// Validate required fields
		if (typeof maHocKyBody !== 'string' || maHocKyBody.trim() === '') {
			return NextResponse.json(
				{ message: 'Thiếu hoặc không hợp lệ trường: maHocKy', code: 'INVALID_INPUT' },
				{ status: 400 }
			);
		}

		const db = getDb();

		try {
			// 3. Lấy danh sách loại môn học để xây dựng lookup map
			const loaiMonHocList = await db.query.loaiMonHoc.findMany();
			const giaLookup: Record<string, number> = {};
			
			for (const loai of loaiMonHocList) {
				giaLookup[loai.maLoaiMonHoc] = parseMoney(loai.giaMotTinChi);
			}

			// 4. Kiểm tra học kỳ tồn tại và lấy namHoc
			const existingHocKy = await db.query.hocKyTrongNam.findFirst({
				where: eq(hocKyTrongNam.maHocKy, maHocKyBody!),
			});

			if (!existingHocKy) {
				return NextResponse.json(
					{ message: `Không tìm thấy học kỳ với mã '${maHocKyBody}'`, code: 'HOC_KY_NOT_FOUND' },
					{ status: 404 }
				);
			}

			const namHoc = existingHocKy.namHoc;

			// 5. Kiểm tra năm học hợp lệ
			const currentYear = new Date().getFullYear();
			if (namHoc < currentYear - 5 || namHoc > currentYear + 5) {
				return NextResponse.json(
					{ message: `Năm học không hợp lệ (phải trong khoảng ${currentYear - 5} - ${currentYear + 5})`, code: 'INVALID_YEAR' },
					{ status: 400 }
				);
			}

			// 6. Tính toán dữ liệu báo cáo
			// Lấy tất cả phiếu đăng ký học phần trong học kỳ này (PHIEUDANGKYHOCPHAN no longer has NamHoc field)
			const phieuList = await db.query.phieuDangKyHocPhan.findMany({
				where: eq(phieuDangKyHocPhan.maHocKy, maHocKyBody!),
			with: {
				ctPhieuDangKyHocPhan: {
					with: {
						monHoc: {
							with: {
								loaiMonHoc: true,
							},
						},
					},
				},
				phieuThuHocPhi: true,
				sinhVien: {
					with: {
						doiTuong: true,
					},
				},
			},
		});

		// Tính toán cho từng sinh viên
		const studentData: Record<string, {
			soTienDangKy: number;
			soTienPhaiDong: number;
			soTienDaDong: number;
		}> = {};

		for (const phieu of phieuList) {
			const maSinhVien = phieu.maSinhVien;

			if (!studentData[maSinhVien]) {
				studentData[maSinhVien] = {
					soTienDangKy: 0,
					soTienPhaiDong: 0,
					soTienDaDong: 0,
				};
			}

			// Tính SoTienDangKy từ CT_PHIEUDANGKYHOCPHAN
			const soTienDangKy = phieu.ctPhieuDangKyHocPhan.reduce((sum, ct) => {
				const maLoaiMonHoc = ct.monHoc?.maLoaiMonHoc;
				if (!maLoaiMonHoc) {
					throw new Error(`Môn học ${ct.monHoc?.maMonHoc} không có loại môn học`);
				}
				const gia = giaLookup[maLoaiMonHoc];
				if (gia === undefined) {
					throw new Error(`Không tìm thấy giá tín chỉ cho loại môn học '${maLoaiMonHoc}'`);
				}
				return sum + (ct.soTinChi * gia);
			}, 0);

			studentData[maSinhVien].soTienDangKy += soTienDangKy;

			// Tính SoTienPhaiDong (có tính đến DoiTuong)
			const tiLeGiam = phieu.sinhVien?.doiTuong?.tiLeGiamHocPhi ?? 0;
			const soTienPhaiDong = soTienDangKy * (100 - tiLeGiam) / 100;
			studentData[maSinhVien].soTienPhaiDong += soTienPhaiDong;

			// Tính SoTienDaDong từ PHIEUTHUHOCPHI
			const soTienDaDong = phieu.phieuThuHocPhi.reduce((sum, p) => {
				return sum + parseMoney(p.soTienThu);
			}, 0);

			studentData[maSinhVien].soTienDaDong += soTienDaDong;
		}

		// 8. Lưu báo cáo vào database
		const result = await db.transaction(async (tx) => {
			// Insert báo cáo chính (BAOCAO_THUHOCPHI no longer has NamHoc field)
			// MaBaoCao is automatically set by database trigger
			const [insertedBaoCao] = await tx.insert(baoCaoThuHocPhi).values({
				maBaoCao: sql`DEFAULT`,
				maHocKy: maHocKyBody!,
			}).returning();

			// Insert chi tiết báo cáo
			const chiTietValues = Object.entries(studentData).map(([maSinhVien, data]) => ({
				maBaoCao: insertedBaoCao.maBaoCao,
				maSinhVien,
				soTienDangKy: data.soTienDangKy.toString(),
				soTienPhaiDong: data.soTienPhaiDong.toString(),
				soTienConLai: (data.soTienPhaiDong - data.soTienDaDong).toString(),
			}));

			if (chiTietValues.length > 0) {
				await tx.insert(ctBaoCaoThuHocPhi).values(chiTietValues);
			}

			return {
				maBaoCao: insertedBaoCao.maBaoCao,
				maHocKy: insertedBaoCao.maHocKy,
				namHoc: namHoc, // Get from hocKy record
				soSinhVien: chiTietValues.length,
			};
		});

		return NextResponse.json({
			message: 'Tạo báo cáo thành công',
			data: result,
		}, { status: 201 });

	} catch (error) {
		console.error('Lỗi khi tạo báo cáo thu học phí:', error);
		
		if (error instanceof Error && error.message && (
			error.message.includes('Không tìm thấy giá tín chỉ') ||
			error.message.includes('không có loại môn học')
		)) {
			return NextResponse.json(
				{ message: `Cấu hình hệ thống lỗi: ${error.message}`, code: 'SERVER_MISCONFIG' },
				{ status: 500 }
			);
		}
		
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi tạo báo cáo thu học phí', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

