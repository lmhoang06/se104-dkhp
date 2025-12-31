import { NextResponse, type NextRequest } from 'next/server';
import { getRouteAccessController } from '@/app/auth/container';
import { getDb } from '@/app/db/drizzle';
import { hocKyTrongNam, monHocMo, phieuDangKyHocPhan, baoCaoKqDkhp, baoCaoThuHocPhi } from '@/db/schema';
import { eq, and } from 'drizzle-orm';

export const runtime = 'nodejs';

/**
 * Lấy danh sách học kỳ trong năm.
 * 
 * GET /api/quan-ly-hoc-ky
 * Query params (optional):
 *   - namHoc: lọc theo năm học
 */
export async function GET(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/quan-ly-hoc-ky';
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
	const namHocParam = searchParams.get('namHoc')?.trim();

	const db = getDb();

	try {
		// 3. Xây dựng điều kiện lọc
		let whereCondition = undefined;

		if (namHocParam) {
			const namHoc = parseInt(namHocParam, 10);
			if (!isNaN(namHoc)) {
				whereCondition = eq(hocKyTrongNam.namHoc, namHoc);
			}
		}

		// 4. Truy vấn danh sách học kỳ
		const hocKyList = await db.query.hocKyTrongNam.findMany({
			where: whereCondition,
		});

		// 5. Sắp xếp theo năm học (giảm dần) rồi theo mã học kỳ
		const sortedHocKy = hocKyList
			.map((item) => ({
				maHocKy: item.maHocKy,
				tenHocKy: item.tenHocKy,
				namHoc: item.namHoc,
				ngayBatDauDKHP: item.ngayBatDauDKHP,
				ngayKetThucDKHP: item.ngayKetThucDKHP,
				hanDongHocPhi: item.hanDongHocPhi,
			}))
			.sort((a, b) => {
				if (a.namHoc !== b.namHoc) {
					return b.namHoc - a.namHoc; // Năm học giảm dần
				}
				return a.maHocKy.localeCompare(b.maHocKy); // Mã học kỳ tăng dần
			});

		return NextResponse.json({
			message: 'Lấy danh sách học kỳ thành công',
			data: sortedHocKy,
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi lấy danh sách học kỳ:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi lấy danh sách học kỳ', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

/**
 * Tạo học kỳ mới.
 * 
 * POST /api/quan-ly-hoc-ky
 * Body: { maHocKy, tenHocKy, namHoc, ngayBatDauDKHP, ngayKetThucDKHP, hanDongHocPhi }
 */
export async function POST(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/quan-ly-hoc-ky';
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
		maHocKy?: string;
		tenHocKy?: string;
		namHoc?: number;
		ngayBatDauDKHP?: string;
		ngayKetThucDKHP?: string;
		hanDongHocPhi?: string;
	};

	try {
		body = await request.json();
	} catch {
		return NextResponse.json({ message: 'Body JSON không hợp lệ', code: 'INVALID_INPUT' }, { status: 400 });
	}

	const {
		maHocKy: maHocKyBody,
		tenHocKy: tenHocKyBody,
		namHoc: namHocBody,
		ngayBatDauDKHP: ngayBatDauDKHPBody,
		ngayKetThucDKHP: ngayKetThucDKHPBody,
		hanDongHocPhi: hanDongHocPhiBody,
	} = body;

	// Validate required fields
	const missingFields: string[] = [];
	if (typeof maHocKyBody !== 'string' || maHocKyBody.trim() === '') missingFields.push('maHocKy');
	if (typeof tenHocKyBody !== 'string' || tenHocKyBody.trim() === '') missingFields.push('tenHocKy');
	if (typeof namHocBody !== 'number' || namHocBody < 2000) missingFields.push('namHoc');
	if (typeof ngayBatDauDKHPBody !== 'string' || ngayBatDauDKHPBody.trim() === '') missingFields.push('ngayBatDauDKHP');
	if (typeof ngayKetThucDKHPBody !== 'string' || ngayKetThucDKHPBody.trim() === '') missingFields.push('ngayKetThucDKHP');
	if (typeof hanDongHocPhiBody !== 'string' || hanDongHocPhiBody.trim() === '') missingFields.push('hanDongHocPhi');

	if (missingFields.length > 0) {
		return NextResponse.json(
			{ message: `Thiếu hoặc không hợp lệ các trường: ${missingFields.join(', ')}`, code: 'INVALID_INPUT' },
			{ status: 400 }
		);
	}

	// Validate dates
	const ngayBatDauDate = new Date(ngayBatDauDKHPBody!);
	const ngayKetThucDate = new Date(ngayKetThucDKHPBody!);
	const hanDongHocPhiDate = new Date(hanDongHocPhiBody!);

	if (isNaN(ngayBatDauDate.getTime()) || isNaN(ngayKetThucDate.getTime()) || isNaN(hanDongHocPhiDate.getTime())) {
		return NextResponse.json(
			{ message: 'Một hoặc nhiều ngày không hợp lệ', code: 'INVALID_DATE' },
			{ status: 400 }
		);
	}

	// Validate date constraints
	if (ngayBatDauDate > ngayKetThucDate) {
		return NextResponse.json(
			{ message: 'Ngày bắt đầu đăng ký học phần không được sau ngày kết thúc', code: 'INVALID_DATE_RANGE' },
			{ status: 400 }
		);
	}

	// Validate year constraints
	const namHocYear = namHocBody!;
	if (ngayBatDauDate.getFullYear() < namHocYear) {
		return NextResponse.json(
			{ message: `Năm của ngày bắt đầu đăng ký học phần phải >= ${namHocYear}`, code: 'INVALID_YEAR' },
			{ status: 400 }
		);
	}
	if (ngayKetThucDate.getFullYear() < namHocYear) {
		return NextResponse.json(
			{ message: `Năm của ngày kết thúc đăng ký học phần phải >= ${namHocYear}`, code: 'INVALID_YEAR' },
			{ status: 400 }
		);
	}
	if (hanDongHocPhiDate.getFullYear() < namHocYear) {
		return NextResponse.json(
			{ message: `Năm của hạn đóng học phí phải >= ${namHocYear}`, code: 'INVALID_YEAR' },
			{ status: 400 }
		);
	}

	const db = getDb();

	try {
		// 3. Kiểm tra mã học kỳ đã tồn tại chưa
		const existingHocKy = await db.query.hocKyTrongNam.findFirst({
			where: eq(hocKyTrongNam.maHocKy, maHocKyBody!.trim()),
		});

		if (existingHocKy) {
			return NextResponse.json(
				{ message: `Mã học kỳ '${maHocKyBody}' đã tồn tại`, code: 'DUPLICATE_MA_HOC_KY' },
				{ status: 400 }
			);
		}

		// 4. Thêm học kỳ mới
		await db.transaction(async (tx) => {
			await tx.insert(hocKyTrongNam).values({
				maHocKy: maHocKyBody!.trim(),
				tenHocKy: tenHocKyBody!.trim(),
				namHoc: namHocBody!,
				ngayBatDauDKHP: ngayBatDauDKHPBody!,
				ngayKetThucDKHP: ngayKetThucDKHPBody!,
				hanDongHocPhi: hanDongHocPhiBody!,
			});
		});

		return NextResponse.json({
			message: 'Tạo học kỳ thành công',
			data: {
				maHocKy: maHocKyBody!.trim(),
				tenHocKy: tenHocKyBody!.trim(),
				namHoc: namHocBody!,
				ngayBatDauDKHP: ngayBatDauDKHPBody!,
				ngayKetThucDKHP: ngayKetThucDKHPBody!,
				hanDongHocPhi: hanDongHocPhiBody!,
			},
		}, { status: 201 });

	} catch (error) {
		console.error('Lỗi khi tạo học kỳ:', error);
		
		// Kiểm tra lỗi constraint
		const errorMessage = error instanceof Error ? error.message : '';
		if (errorMessage.includes('constraint') || errorMessage.includes('violates')) {
			return NextResponse.json(
				{ message: 'Dữ liệu không hợp lệ do vi phạm ràng buộc cơ sở dữ liệu', code: 'DATABASE_CONSTRAINT_VIOLATION' },
				{ status: 400 }
			);
		}

		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi tạo học kỳ', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

/**
 * Cập nhật học kỳ.
 * 
 * PUT /api/quan-ly-hoc-ky?maHocKy=HK1
 * Body: { tenHocKy?, namHoc?, ngayBatDauDKHP?, ngayKetThucDKHP?, hanDongHocPhi? }
 */
export async function PUT(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/quan-ly-hoc-ky';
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
	const maHocKyParam = searchParams.get('maHocKy')?.trim();

	if (!maHocKyParam) {
		return NextResponse.json(
			{ message: 'Thiếu mã học kỳ', code: 'MISSING_MA_HOC_KY' },
			{ status: 400 }
		);
	}

	// 3. Đọc và validate body
	let body: {
		tenHocKy?: string;
		namHoc?: number;
		ngayBatDauDKHP?: string;
		ngayKetThucDKHP?: string;
		hanDongHocPhi?: string;
	};

	try {
		body = await request.json();
	} catch {
		return NextResponse.json({ message: 'Body JSON không hợp lệ', code: 'INVALID_INPUT' }, { status: 400 });
	}

	const {
		tenHocKy: tenHocKyBody,
		namHoc: namHocBody,
		ngayBatDauDKHP: ngayBatDauDKHPBody,
		ngayKetThucDKHP: ngayKetThucDKHPBody,
		hanDongHocPhi: hanDongHocPhiBody,
	} = body;

	const db = getDb();

	try {
		// 4. Tìm học kỳ hiện tại
		const existingHocKy = await db.query.hocKyTrongNam.findFirst({
			where: eq(hocKyTrongNam.maHocKy, maHocKyParam),
		});

		if (!existingHocKy) {
			return NextResponse.json(
				{ message: `Không tìm thấy học kỳ với mã '${maHocKyParam}'`, code: 'HOC_KY_NOT_FOUND' },
				{ status: 404 }
			);
		}

		// 5. Validate và chuẩn bị các trường cập nhật
		const updates: {
			tenHocKy?: string;
			namHoc?: number;
			ngayBatDauDKHP?: string;
			ngayKetThucDKHP?: string;
			hanDongHocPhi?: string;
		} = {};

		// Get current values for validation
		let currentNamHoc = existingHocKy.namHoc;
		let currentNgayBatDau = existingHocKy.ngayBatDauDKHP;
		let currentNgayKetThuc = existingHocKy.ngayKetThucDKHP;
		let currentHanDongHocPhi = existingHocKy.hanDongHocPhi;

		if (tenHocKyBody !== undefined) {
			if (typeof tenHocKyBody !== 'string' || tenHocKyBody.trim() === '') {
				return NextResponse.json(
					{ message: 'Tên học kỳ không hợp lệ', code: 'INVALID_TEN_HOC_KY' },
					{ status: 400 }
				);
			}
			updates.tenHocKy = tenHocKyBody.trim();
		}

		if (namHocBody !== undefined) {
			if (typeof namHocBody !== 'number' || namHocBody < 2000) {
				return NextResponse.json(
					{ message: 'Năm học không hợp lệ (phải >= 2000)', code: 'INVALID_NAM_HOC' },
					{ status: 400 }
				);
			}
			updates.namHoc = namHocBody;
			currentNamHoc = namHocBody;
		}

		if (ngayBatDauDKHPBody !== undefined) {
			if (typeof ngayBatDauDKHPBody !== 'string' || ngayBatDauDKHPBody.trim() === '') {
				return NextResponse.json(
					{ message: 'Ngày bắt đầu đăng ký học phần không hợp lệ', code: 'INVALID_DATE' },
					{ status: 400 }
				);
			}
			const date = new Date(ngayBatDauDKHPBody);
			if (isNaN(date.getTime())) {
				return NextResponse.json(
					{ message: 'Ngày bắt đầu đăng ký học phần không hợp lệ', code: 'INVALID_DATE' },
					{ status: 400 }
				);
			}
			if (date.getFullYear() < currentNamHoc) {
				return NextResponse.json(
					{ message: `Năm của ngày bắt đầu đăng ký học phần phải >= ${currentNamHoc}`, code: 'INVALID_YEAR' },
					{ status: 400 }
				);
			}
			updates.ngayBatDauDKHP = ngayBatDauDKHPBody.trim();
			currentNgayBatDau = ngayBatDauDKHPBody.trim();
		}

		if (ngayKetThucDKHPBody !== undefined) {
			if (typeof ngayKetThucDKHPBody !== 'string' || ngayKetThucDKHPBody.trim() === '') {
				return NextResponse.json(
					{ message: 'Ngày kết thúc đăng ký học phần không hợp lệ', code: 'INVALID_DATE' },
					{ status: 400 }
				);
			}
			const date = new Date(ngayKetThucDKHPBody);
			if (isNaN(date.getTime())) {
				return NextResponse.json(
					{ message: 'Ngày kết thúc đăng ký học phần không hợp lệ', code: 'INVALID_DATE' },
					{ status: 400 }
				);
			}
			if (date.getFullYear() < currentNamHoc) {
				return NextResponse.json(
					{ message: `Năm của ngày kết thúc đăng ký học phần phải >= ${currentNamHoc}`, code: 'INVALID_YEAR' },
					{ status: 400 }
				);
			}
			updates.ngayKetThucDKHP = ngayKetThucDKHPBody.trim();
			currentNgayKetThuc = ngayKetThucDKHPBody.trim();
		}

		if (hanDongHocPhiBody !== undefined) {
			if (typeof hanDongHocPhiBody !== 'string' || hanDongHocPhiBody.trim() === '') {
				return NextResponse.json(
					{ message: 'Hạn đóng học phí không hợp lệ', code: 'INVALID_DATE' },
					{ status: 400 }
				);
			}
			const date = new Date(hanDongHocPhiBody);
			if (isNaN(date.getTime())) {
				return NextResponse.json(
					{ message: 'Hạn đóng học phí không hợp lệ', code: 'INVALID_DATE' },
					{ status: 400 }
				);
			}
			if (date.getFullYear() < currentNamHoc) {
				return NextResponse.json(
					{ message: `Năm của hạn đóng học phí phải >= ${currentNamHoc}`, code: 'INVALID_YEAR' },
					{ status: 400 }
				);
			}
			updates.hanDongHocPhi = hanDongHocPhiBody.trim();
			currentHanDongHocPhi = hanDongHocPhiBody.trim();
		}

		// Validate date range: start <= end
		const ngayBatDau = new Date(currentNgayBatDau);
		const ngayKetThuc = new Date(currentNgayKetThuc);
		if (ngayBatDau > ngayKetThuc) {
			return NextResponse.json(
				{ message: 'Ngày bắt đầu đăng ký học phần không được sau ngày kết thúc', code: 'INVALID_DATE_RANGE' },
				{ status: 400 }
			);
		}

		if (Object.keys(updates).length === 0) {
			return NextResponse.json(
				{ message: 'Không có trường nào để cập nhật', code: 'NO_UPDATES' },
				{ status: 400 }
			);
		}

		// 6. Cập nhật học kỳ
		await db.transaction(async (tx) => {
			await tx.update(hocKyTrongNam)
				.set(updates)
				.where(eq(hocKyTrongNam.maHocKy, maHocKyParam));
		});

		return NextResponse.json({
			message: 'Cập nhật học kỳ thành công',
			data: { maHocKy: maHocKyParam },
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi cập nhật học kỳ:', error);
		
		// Kiểm tra lỗi constraint
		const errorMessage = error instanceof Error ? error.message : '';
		if (errorMessage.includes('constraint') || errorMessage.includes('violates')) {
			return NextResponse.json(
				{ message: 'Dữ liệu không hợp lệ do vi phạm ràng buộc cơ sở dữ liệu', code: 'DATABASE_CONSTRAINT_VIOLATION' },
				{ status: 400 }
			);
		}

		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi cập nhật học kỳ', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

/**
 * Cập nhật một phần học kỳ (alias cho PUT).
 * 
 * PATCH /api/quan-ly-hoc-ky?maHocKy=HK1
 * Body: { tenHocKy?, namHoc?, ngayBatDauDKHP?, ngayKetThucDKHP?, hanDongHocPhi? }
 */
export async function PATCH(request: NextRequest) {
	// PATCH có logic giống PUT, gọi lại PUT
	return PUT(request);
}

/**
 * Xóa học kỳ.
 * 
 * DELETE /api/quan-ly-hoc-ky?maHocKy=HK1
 */
export async function DELETE(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/quan-ly-hoc-ky';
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
	const maHocKyParam = searchParams.get('maHocKy')?.trim();

	if (!maHocKyParam) {
		return NextResponse.json(
			{ message: 'Thiếu mã học kỳ', code: 'MISSING_MA_HOC_KY' },
			{ status: 400 }
		);
	}

	const db = getDb();

	try {
		// 3. Kiểm tra học kỳ tồn tại
		const existingHocKy = await db.query.hocKyTrongNam.findFirst({
			where: eq(hocKyTrongNam.maHocKy, maHocKyParam),
		});

		if (!existingHocKy) {
			return NextResponse.json(
				{ message: `Không tìm thấy học kỳ với mã '${maHocKyParam}'`, code: 'HOC_KY_NOT_FOUND' },
				{ status: 404 }
			);
		}

		// 4. Kiểm tra xem có môn học mở nào đang tham chiếu đến học kỳ này không
		const relatedMonHocMo = await db.query.monHocMo.findFirst({
			where: eq(monHocMo.maHocKy, maHocKyParam),
		});

		if (relatedMonHocMo) {
			return NextResponse.json(
				{ message: 'Không thể xóa học kỳ vì đang có môn học mở tham chiếu đến học kỳ này', code: 'HAS_RELATED_RECORDS' },
				{ status: 400 }
			);
		}

		// 5. Kiểm tra xem có phiếu đăng ký học phần nào đang tham chiếu đến học kỳ này không
		const relatedPhieuDangKy = await db.query.phieuDangKyHocPhan.findFirst({
			where: eq(phieuDangKyHocPhan.maHocKy, maHocKyParam),
		});

		if (relatedPhieuDangKy) {
			return NextResponse.json(
				{ message: 'Không thể xóa học kỳ vì đang có phiếu đăng ký học phần tham chiếu đến học kỳ này', code: 'HAS_RELATED_RECORDS' },
				{ status: 400 }
			);
		}

		// 6. Kiểm tra xem có báo cáo kết quả đăng ký học phần nào đang tham chiếu đến học kỳ này không
		const relatedBaoCaoKqDkhp = await db.query.baoCaoKqDkhp.findFirst({
			where: eq(baoCaoKqDkhp.maHocKy, maHocKyParam),
		});

		if (relatedBaoCaoKqDkhp) {
			return NextResponse.json(
				{ message: 'Không thể xóa học kỳ vì đang có báo cáo kết quả đăng ký học phần tham chiếu đến học kỳ này', code: 'HAS_RELATED_RECORDS' },
				{ status: 400 }
			);
		}

		// 7. Kiểm tra xem có báo cáo thu học phí nào đang tham chiếu đến học kỳ này không
		const relatedBaoCaoThuHocPhi = await db.query.baoCaoThuHocPhi.findFirst({
			where: eq(baoCaoThuHocPhi.maHocKy, maHocKyParam),
		});

		if (relatedBaoCaoThuHocPhi) {
			return NextResponse.json(
				{ message: 'Không thể xóa học kỳ vì đang có báo cáo thu học phí tham chiếu đến học kỳ này', code: 'HAS_RELATED_RECORDS' },
				{ status: 400 }
			);
		}

		// 8. Xóa học kỳ
		await db.transaction(async (tx) => {
			await tx.delete(hocKyTrongNam)
				.where(eq(hocKyTrongNam.maHocKy, maHocKyParam));
		});

		return NextResponse.json({
			message: 'Xóa học kỳ thành công',
			data: {
				maHocKy: maHocKyParam,
			},
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi xóa học kỳ:', error);

		// Kiểm tra lỗi foreign key constraint
		const errorMessage = error instanceof Error ? error.message : '';
		if (errorMessage.includes('foreign key') || errorMessage.includes('violates')) {
			return NextResponse.json(
				{ message: 'Không thể xóa học kỳ vì đang được sử dụng trong hệ thống', code: 'FOREIGN_KEY_CONSTRAINT' },
				{ status: 400 }
			);
		}

		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi xóa học kỳ', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

