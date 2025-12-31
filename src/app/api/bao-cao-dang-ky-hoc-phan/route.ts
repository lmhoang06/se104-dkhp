import { NextResponse, type NextRequest } from 'next/server';
import { getRouteAccessController } from '@/app/auth/container';
import { getDb } from '@/app/db/drizzle';
import { baoCaoKqDkhp, ctBaoCaoKqDkhp, phieuDangKyHocPhan, hocKyTrongNam } from '@/db/schema';
import { eq, and, desc, inArray, sql } from 'drizzle-orm';

export const runtime = 'nodejs';

/**
 * Lấy danh sách báo cáo kết quả đăng ký học phần.
 * 
 * GET /api/bao-cao-dang-ky-hoc-phan
 * Query params:
 *   - maHocKy: lọc theo mã học kỳ
 *   - namHoc: lọc theo năm học
 *   - maBaoCao: lấy chi tiết một báo cáo cụ thể
 *   - sortField: sắp xếp theo trường (maMonHoc, tenMonHoc, soLuongDangKy)
 *   - sortOrder: thứ tự sắp xếp (asc, desc)
 *   - filterMaMonHoc: lọc theo mã môn học
 *   - filterTenMonHoc: lọc theo tên môn học
 */
export async function GET(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/bao-cao-dang-ky-hoc-phan';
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
	const filterMaMonHocParam = searchParams.get('filterMaMonHoc')?.trim();
	const filterTenMonHocParam = searchParams.get('filterTenMonHoc')?.trim();

	const db = getDb();

	try {
		// 3. Nếu có maBaoCao, trả về chi tiết báo cáo
		if (maBaoCaoParam) {
			const baoCao = await db.query.baoCaoKqDkhp.findFirst({
				where: eq(baoCaoKqDkhp.maBaoCao, maBaoCaoParam),
				with: {
					ctBaoCaoKqDkhp: {
						with: {
							monHoc: true,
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
			let details = baoCao.ctBaoCaoKqDkhp.map((ct) => ({
				maMonHoc: ct.maMonHoc,
				tenMonHoc: ct.monHoc?.tenMonHoc || '',
				soLuongDangKy: ct.sldk,
			}));

			if (filterMaMonHocParam) {
				details = details.filter((d) =>
					d.maMonHoc.toLowerCase().includes(filterMaMonHocParam.toLowerCase())
				);
			}

			if (filterTenMonHocParam) {
				details = details.filter((d) =>
					d.tenMonHoc.toLowerCase().includes(filterTenMonHocParam.toLowerCase())
				);
			}

			// Apply sorting
			const sortField = sortFieldParam || 'maMonHoc';
			const sortOrder = sortOrderParam === 'desc' ? 'desc' : 'asc';

			details.sort((a, b) => {
				let aVal: string | number;
				let bVal: string | number;

				if (sortField === 'soLuongDangKy') {
					aVal = a.soLuongDangKy;
					bVal = b.soLuongDangKy;
				} else if (sortField === 'tenMonHoc') {
					aVal = a.tenMonHoc;
					bVal = b.tenMonHoc;
				} else {
					aVal = a.maMonHoc;
					bVal = b.maMonHoc;
				}

				if (typeof aVal === 'number' && typeof bVal === 'number') {
					return sortOrder === 'asc' ? aVal - bVal : bVal - aVal;
				}

				const compare = String(aVal).localeCompare(String(bVal));
				return sortOrder === 'asc' ? compare : -compare;
			});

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
				},
			}, { status: 200 });
		}

		// 4. Lấy danh sách báo cáo
		const filters: ReturnType<typeof eq>[] = [];

		if (maHocKyParam) {
			filters.push(eq(baoCaoKqDkhp.maHocKy, maHocKyParam));
		}

		// Note: namHoc is no longer a field in BAOCAO_KQ_DKHP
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
					filters.push(inArray(baoCaoKqDkhp.maHocKy, hocKyWithNamHoc));
				} else {
					// No hocKy found with this namHoc, return empty result
					return NextResponse.json({
						message: 'Lấy danh sách báo cáo thành công',
						data: [],
					}, { status: 200 });
				}
			}
		}

		const reports = await db.query.baoCaoKqDkhp.findMany({
			where: filters.length > 0 ? and(...filters) : undefined,
			with: {
				hocKy: true, // Include hocKy to get namHoc
			},
			orderBy: [desc(baoCaoKqDkhp.maHocKy)],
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
		console.error('Lỗi khi lấy báo cáo đăng ký học phần:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi lấy báo cáo đăng ký học phần', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

/**
 * Tạo báo cáo kết quả đăng ký học phần mới.
 * 
 * POST /api/bao-cao-dang-ky-hoc-phan
 * Body: { maHocKy: string, namHoc: number }
 */
export async function POST(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/bao-cao-dang-ky-hoc-phan';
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
			// 3. Kiểm tra học kỳ tồn tại và lấy namHoc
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

			// 4. Kiểm tra năm học hợp lệ
			const currentYear = new Date().getFullYear();
			if (namHoc < currentYear - 5 || namHoc > currentYear + 5) {
				return NextResponse.json(
					{ message: `Năm học không hợp lệ (phải trong khoảng ${currentYear - 5} - ${currentYear + 5})`, code: 'INVALID_YEAR' },
					{ status: 400 }
				);
			}

			// 5. Tính toán dữ liệu báo cáo
			// Lấy tất cả phiếu đăng ký học phần trong học kỳ này (PHIEUDANGKYHOCPHAN no longer has NamHoc field)
			const phieuList = await db.query.phieuDangKyHocPhan.findMany({
				where: eq(phieuDangKyHocPhan.maHocKy, maHocKyBody!),
			with: {
				ctPhieuDangKyHocPhan: {
					with: {
						monHoc: true,
					},
				},
			},
		});

		// Đếm số lượng đăng ký theo môn học
		const courseCounts: Record<string, { tenMonHoc: string; count: number }> = {};

		for (const phieu of phieuList) {
			for (const ct of phieu.ctPhieuDangKyHocPhan) {
				const maMonHoc = ct.maMonHoc;
				if (!courseCounts[maMonHoc]) {
					courseCounts[maMonHoc] = {
						tenMonHoc: ct.monHoc?.tenMonHoc || '',
						count: 0,
					};
				}
				courseCounts[maMonHoc].count += 1;
			}
		}

		// 7. Lưu báo cáo vào database
		const result = await db.transaction(async (tx) => {
			// Insert báo cáo chính (BAOCAO_KQ_DKHP no longer has NamHoc field)
			// MaBaoCao is automatically set by database trigger
			const [insertedBaoCao] = await tx.insert(baoCaoKqDkhp).values({
				maBaoCao: sql`DEFAULT`,
				maHocKy: maHocKyBody!,
			}).returning();

			// Insert chi tiết báo cáo
			const chiTietValues = Object.entries(courseCounts).map(([maMonHoc, data]) => ({
				maBaoCao: insertedBaoCao.maBaoCao,
				maMonHoc,
				sldk: data.count,
			}));

			if (chiTietValues.length > 0) {
				await tx.insert(ctBaoCaoKqDkhp).values(chiTietValues);
			}

			return {
				maBaoCao: insertedBaoCao.maBaoCao,
				maHocKy: insertedBaoCao.maHocKy,
				namHoc: namHoc, // Get from hocKy record
				soMonHoc: chiTietValues.length,
			};
		});

		return NextResponse.json({
			message: 'Tạo báo cáo thành công',
			data: result,
		}, { status: 201 });

	} catch (error) {
		console.error('Lỗi khi tạo báo cáo đăng ký học phần:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi tạo báo cáo đăng ký học phần', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

