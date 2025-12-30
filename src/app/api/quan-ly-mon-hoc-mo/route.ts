import { NextResponse, type NextRequest } from 'next/server';
import { getRouteAccessController } from '@/app/auth/container';
import { getDb } from '@/app/db/drizzle';
import { monHocMo, monHoc, hocKyTrongNam, phieuDangKyHocPhan, ctPhieuDangKyHocPhan } from '@/db/schema';
import { eq, and, inArray } from 'drizzle-orm';
import { fetchThamSo } from '@/app/api/utils/tham-so';

export const runtime = 'nodejs';

/**
 * Lấy học kỳ và năm học hiện tại từ environment variables.
 * 
 * GET /api/quan-ly-mon-hoc-mo/current
 */
export async function GET(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/quan-ly-mon-hoc-mo';
	const accessToken = request.cookies.get('access_token')?.value;
	const routeAccessController = getRouteAccessController();

	const accessResult = await routeAccessController.checkAccess(pathname, accessToken);
	if (!accessResult.allowed) {
		if (accessResult.reason === 'UNAUTHENTICATED') {
			return NextResponse.json({ message: 'Chưa đăng nhập', code: 'UNAUTHENTICATED' }, { status: 401 });
		}
		return NextResponse.json({ message: 'Không có quyền thực hiện thao tác này', code: 'INSUFFICIENT_PERMISSIONS' }, { status: 403 });
	}

	// 2. Check if this is a request for current HocKy-NamHoc
	const searchParams = request.nextUrl.searchParams;
	if (searchParams.get('current') === 'true') {
		try {
			// Lấy cấu hình học kỳ từ thamso
			const thamSo = await fetchThamSo(['maHocKyHienTai', 'namHocHienTai']);
			
			const maHocKy = thamSo.MaHocKyHienTai;
			const namHoc = thamSo.NamHocHienTai;

			if (!maHocKy || namHoc === undefined) {
				return NextResponse.json(
					{ message: 'Cấu hình hệ thống lỗi: Thiếu MaHocKyHienTai hoặc NamHocHienTai', code: 'SERVER_MISCONFIG' },
					{ status: 500 }
				);
			}

			return NextResponse.json({
				message: 'Lấy học kỳ và năm học hiện tại thành công',
				data: {
					maHocKy,
					namHoc,
				},
			}, { status: 200 });
		} catch (error) {
			console.error('Lỗi khi lấy học kỳ và năm học hiện tại:', error);
			if (error instanceof Error && error.message.includes('Không tìm thấy tham số hệ thống')) {
				return NextResponse.json(
					{ message: error.message, code: 'SERVER_MISCONFIG' },
					{ status: 500 }
				);
			}
			return NextResponse.json(
				{ message: 'Lỗi máy chủ khi lấy học kỳ và năm học hiện tại', code: 'INTERNAL_SERVER_ERROR' },
				{ status: 500 }
			);
		}
	}

	// 3. Original GET handler for fetching MonHocMo list
	/**
	 * Lấy danh sách môn học mở cho một học kỳ và năm học.
	 * 
	 * GET /api/quan-ly-mon-hoc-mo?maHocKy=HK1&namHoc=2024
	 */
	const maHocKyParam = searchParams.get('maHocKy')?.trim();
	const namHocParam = searchParams.get('namHoc')?.trim();

	if (!maHocKyParam || !namHocParam) {
		return NextResponse.json(
			{ message: 'Thiếu mã học kỳ hoặc năm học', code: 'MISSING_PARAMS' },
			{ status: 400 }
		);
	}

	const namHoc = parseInt(namHocParam, 10);
	if (isNaN(namHoc)) {
		return NextResponse.json(
			{ message: 'Năm học không hợp lệ', code: 'INVALID_NAM_HOC' },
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

		// 4. Truy vấn danh sách môn học mở
		const courses = await db.query.monHocMo.findMany({
			where: and(
				eq(monHocMo.maHocKy, maHocKyParam),
				eq(monHocMo.namHoc, namHoc)
			),
			with: {
				monHoc: {
					with: {
						loaiMonHoc: true,
					},
				},
			},
		});

		// 5. Format dữ liệu trả về
		const result = courses.map((item) => ({
			maHocKy: item.maHocKy,
			namHoc: item.namHoc,
			maMonHoc: item.maMonHoc,
			monHoc: item.monHoc ? {
				maMonHoc: item.monHoc.maMonHoc,
				tenMonHoc: item.monHoc.tenMonHoc,
				soTiet: item.monHoc.soTiet,
				maLoaiMonHoc: item.monHoc.maLoaiMonHoc,
				loaiMonHoc: item.monHoc.loaiMonHoc ? {
					maLoaiMonHoc: item.monHoc.loaiMonHoc.maLoaiMonHoc,
					tenLoaiMonHoc: item.monHoc.loaiMonHoc.tenLoaiMonHoc,
				} : null,
			} : null,
		}));

		return NextResponse.json({
			message: 'Lấy danh sách môn học mở thành công',
			data: result,
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi lấy danh sách môn học mở:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi lấy danh sách môn học mở', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

/**
 * Thêm môn học vào danh sách môn học mở.
 * Sử dụng học kỳ và năm học hiện tại từ environment variables.
 * 
 * POST /api/quan-ly-mon-hoc-mo
 * Body: { maMonHoc }
 */
export async function POST(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/quan-ly-mon-hoc-mo';
	const accessToken = request.cookies.get('access_token')?.value;
	const routeAccessController = getRouteAccessController();

	const accessResult = await routeAccessController.checkAccess(pathname, accessToken);
	if (!accessResult.allowed) {
		if (accessResult.reason === 'UNAUTHENTICATED') {
			return NextResponse.json({ message: 'Chưa đăng nhập', code: 'UNAUTHENTICATED' }, { status: 401 });
		}
		return NextResponse.json({ message: 'Không có quyền thực hiện thao tác này', code: 'INSUFFICIENT_PERMISSIONS' }, { status: 403 });
	}

	try {
		// 2. Lấy cấu hình học kỳ từ thamso
		const thamSo = await fetchThamSo(['maHocKyHienTai', 'namHocHienTai']);
		
		const maHocKy = thamSo.MaHocKyHienTai;
		const namHoc = thamSo.NamHocHienTai;

		if (!maHocKy || namHoc === undefined) {
			return NextResponse.json(
				{ message: 'Cấu hình hệ thống lỗi: Thiếu MaHocKyHienTai hoặc NamHocHienTai', code: 'SERVER_MISCONFIG' },
				{ status: 500 }
			);
		}

		// 3. Đọc và validate body
		let body: {
			maMonHoc?: string;
		};

		try {
			body = await request.json();
		} catch {
			return NextResponse.json({ message: 'Body JSON không hợp lệ', code: 'INVALID_INPUT' }, { status: 400 });
		}

		const { maMonHoc: maMonHocBody } = body;

		// Validate required fields
		if (typeof maMonHocBody !== 'string' || maMonHocBody.trim() === '') {
			return NextResponse.json(
				{ 
					message: 'Thiếu hoặc không hợp lệ trường: maMonHoc', 
					code: 'INVALID_INPUT',
					data: {
						maHocKy: maHocKy,
						namHoc: namHoc,
					}
				},
				{ status: 400 }
			);
		}

		const db = getDb();
		// 4. Kiểm tra học kỳ tồn tại
		const existingHocKy = await db.query.hocKyTrongNam.findFirst({
			where: eq(hocKyTrongNam.maHocKy, maHocKy),
		});

		if (!existingHocKy) {
			return NextResponse.json(
				{ message: `Không tìm thấy học kỳ với mã '${maHocKy}'`, code: 'HOC_KY_NOT_FOUND' },
				{ status: 404 }
			);
		}

		// 5. Kiểm tra môn học tồn tại
		const existingMonHoc = await db.query.monHoc.findFirst({
			where: eq(monHoc.maMonHoc, maMonHocBody!),
		});

		if (!existingMonHoc) {
			return NextResponse.json(
				{ message: `Không tìm thấy môn học với mã '${maMonHocBody}'`, code: 'MON_HOC_NOT_FOUND' },
				{ status: 404 }
			);
		}

		// 6. Kiểm tra môn học đã có trong danh sách môn học mở chưa
		const existingMonHocMo = await db.query.monHocMo.findFirst({
			where: and(
				eq(monHocMo.maHocKy, maHocKy),
				eq(monHocMo.namHoc, namHoc),
				eq(monHocMo.maMonHoc, maMonHocBody!)
			),
		});

		if (existingMonHocMo) {
			return NextResponse.json(
				{ message: `Môn học '${maMonHocBody}' đã có trong danh sách môn học mở của học kỳ hiện tại`, code: 'DUPLICATE_COURSE' },
				{ status: 400 }
			);
		}

		// 7. Thêm môn học vào danh sách môn học mở
		await db.transaction(async (tx) => {
			await tx.insert(monHocMo).values({
				maHocKy: maHocKy,
				namHoc: namHoc,
				maMonHoc: maMonHocBody!,
			});
		});

		return NextResponse.json({
			message: 'Thêm môn học vào danh sách môn học mở thành công',
			data: {
				maHocKy: maHocKy,
				namHoc: namHoc,
				maMonHoc: maMonHocBody,
			},
		}, { status: 201 });

	} catch (error) {
		console.error('Lỗi khi thêm môn học vào danh sách môn học mở:', error);
		if (error instanceof Error && error.message.includes('Không tìm thấy tham số hệ thống')) {
			return NextResponse.json(
				{ message: error.message, code: 'SERVER_MISCONFIG' },
				{ status: 500 }
			);
		}
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi thêm môn học vào danh sách môn học mở', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

/**
 * Xóa môn học khỏi danh sách môn học mở.
 * 
 * DELETE /api/quan-ly-mon-hoc-mo?maHocKy=HK1&namHoc=2024&maMonHoc=MH001
 */
export async function DELETE(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/quan-ly-mon-hoc-mo';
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
	const namHocParam = searchParams.get('namHoc')?.trim();
	const maMonHocParam = searchParams.get('maMonHoc')?.trim();

	if (!maHocKyParam || !namHocParam || !maMonHocParam) {
		return NextResponse.json(
			{ message: 'Thiếu mã học kỳ, năm học hoặc mã môn học', code: 'MISSING_PARAMS' },
			{ status: 400 }
		);
	}

	const namHoc = parseInt(namHocParam, 10);
	if (isNaN(namHoc)) {
		return NextResponse.json(
			{ message: 'Năm học không hợp lệ', code: 'INVALID_NAM_HOC' },
			{ status: 400 }
		);
	}

	const db = getDb();

	try {
		// 3. Kiểm tra môn học có trong danh sách môn học mở không
		const existingMonHocMo = await db.query.monHocMo.findFirst({
			where: and(
				eq(monHocMo.maHocKy, maHocKyParam),
				eq(monHocMo.namHoc, namHoc),
				eq(monHocMo.maMonHoc, maMonHocParam)
			),
		});

		if (!existingMonHocMo) {
			return NextResponse.json(
				{ message: `Không tìm thấy môn học '${maMonHocParam}' trong danh sách môn học mở của học kỳ này`, code: 'MON_HOC_MO_NOT_FOUND' },
				{ status: 404 }
			);
		}

		// 4. Kiểm tra xem có sinh viên đã đăng ký môn học này trong học kỳ này chưa
		const phieuList = await db.query.phieuDangKyHocPhan.findMany({
			where: and(
				eq(phieuDangKyHocPhan.maHocKy, maHocKyParam),
				eq(phieuDangKyHocPhan.namHoc, namHoc)
			)
		});

		const maPhieuList = phieuList.map(p => p.maPhieu);

		if (maPhieuList.length > 0) {
			// Kiểm tra xem có đăng ký nào cho môn học này không
			const existingRegistration = await db.query.ctPhieuDangKyHocPhan.findFirst({
				where: and(
					eq(ctPhieuDangKyHocPhan.maMonHoc, maMonHocParam),
					inArray(ctPhieuDangKyHocPhan.maPhieu, maPhieuList)
				)
			});

			if (existingRegistration) {
				return NextResponse.json({
					message: 'Không thể xóa môn học vì đã có sinh viên đăng ký',
					code: 'COURSE_HAS_REGISTRATIONS'
				}, { status: 400 });
			}
		}

		// 5. Xóa môn học khỏi danh sách môn học mở
		await db.transaction(async (tx) => {
			await tx.delete(monHocMo)
				.where(and(
					eq(monHocMo.maHocKy, maHocKyParam),
					eq(monHocMo.namHoc, namHoc),
					eq(monHocMo.maMonHoc, maMonHocParam)
				));
		});

		return NextResponse.json({
			message: 'Xóa môn học khỏi danh sách môn học mở thành công',
			data: {
				maHocKy: maHocKyParam,
				namHoc: namHoc,
				maMonHoc: maMonHocParam,
			},
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi xóa môn học khỏi danh sách môn học mở:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi xóa môn học khỏi danh sách môn học mở', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

