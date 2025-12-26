import { NextResponse, type NextRequest } from 'next/server';
import { getRouteAccessController } from '@/app/auth/container';
import { getDb } from '@/app/db/drizzle';
import { monHoc, loaiMonHoc } from '@/db/schema';
import { eq, inArray } from 'drizzle-orm';

export const runtime = 'nodejs';

/**
 * Lấy danh sách môn học.
 * 
 * GET /api/mon-hoc
 * Query params:
 *   - maMonHoc: lọc theo mã môn học (có thể nhiều giá trị cách nhau bởi dấu phẩy)
 */
export async function GET(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/mon-hoc';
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
	const maMonHocParam = searchParams.get('maMonHoc')?.trim();

	const db = getDb();

	try {
		// 3. Xây dựng điều kiện lọc
		let whereCondition = undefined;

		if (maMonHocParam) {
			const maMonHocList = maMonHocParam.split(',').map((m) => m.trim()).filter((m) => m !== '');
			if (maMonHocList.length > 0) {
				whereCondition = inArray(monHoc.maMonHoc, maMonHocList);
			}
		}

		// 4. Truy vấn danh sách môn học
		const courses = await db.query.monHoc.findMany({
			where: whereCondition,
			with: {
				loaiMonHoc: true,
			},
		});

		// 5. Format dữ liệu trả về
		const result = courses.map((course) => ({
			maMonHoc: course.maMonHoc,
			tenMonHoc: course.tenMonHoc,
			soTiet: course.soTiet,
			maLoaiMonHoc: course.maLoaiMonHoc,
			loaiMonHoc: course.loaiMonHoc ? {
				maLoaiMonHoc: course.loaiMonHoc.maLoaiMonHoc,
				tenLoaiMonHoc: course.loaiMonHoc.tenLoaiMonHoc,
				soTietMotTinChi: course.loaiMonHoc.soTietMotTinChi,
				giaMotTinChi: course.loaiMonHoc.giaMotTinChi,
			} : null,
		}));

		return NextResponse.json({
			message: 'Lấy danh sách môn học thành công',
			data: result,
			total: result.length,
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi lấy danh sách môn học:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi lấy danh sách môn học', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

/**
 * Tạo môn học mới.
 * 
 * POST /api/mon-hoc
 * Body: { maMonHoc, tenMonHoc, soTiet, maLoaiMonHoc }
 */
export async function POST(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/mon-hoc';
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
		maMonHoc?: string;
		tenMonHoc?: string;
		soTiet?: number;
		maLoaiMonHoc?: string;
	};

	try {
		body = await request.json();
	} catch {
		return NextResponse.json({ message: 'Body JSON không hợp lệ', code: 'INVALID_INPUT' }, { status: 400 });
	}

	const { maMonHoc: maMonHocBody, tenMonHoc: tenMonHocBody, soTiet: soTietBody, maLoaiMonHoc: maLoaiMonHocBody } = body;

	// Validate required fields
	const missingFields: string[] = [];
	if (typeof maMonHocBody !== 'string' || maMonHocBody.trim() === '') missingFields.push('maMonHoc');
	if (typeof tenMonHocBody !== 'string' || tenMonHocBody.trim() === '') missingFields.push('tenMonHoc');
	if (typeof soTietBody !== 'number' || soTietBody <= 0) missingFields.push('soTiet');
	if (typeof maLoaiMonHocBody !== 'string' || maLoaiMonHocBody.trim() === '') missingFields.push('maLoaiMonHoc');

	if (missingFields.length > 0) {
		return NextResponse.json(
			{ message: `Thiếu hoặc không hợp lệ các trường: ${missingFields.join(', ')}`, code: 'INVALID_INPUT' },
			{ status: 400 }
		);
	}

	const db = getDb();

	try {
		// 3. Kiểm tra mã loại môn học tồn tại
		const validLoaiMonHoc = await db.query.loaiMonHoc.findFirst({
			where: eq(loaiMonHoc.maLoaiMonHoc, maLoaiMonHocBody!),
		});

		if (!validLoaiMonHoc) {
			return NextResponse.json(
				{ message: `Mã loại môn học '${maLoaiMonHocBody}' không tồn tại`, code: 'INVALID_LOAI_MON_HOC' },
				{ status: 400 }
			);
		}

		// 4. Kiểm tra mã môn học đã tồn tại chưa
		const existingCourse = await db.query.monHoc.findFirst({
			where: eq(monHoc.maMonHoc, maMonHocBody!),
		});

		if (existingCourse) {
			return NextResponse.json(
				{ message: `Mã môn học '${maMonHocBody}' đã tồn tại`, code: 'DUPLICATE_MA_MON_HOC' },
				{ status: 400 }
			);
		}

		// 5. Thêm môn học mới
		await db.transaction(async (tx) => {
			await tx.insert(monHoc).values({
				maMonHoc: maMonHocBody!,
				tenMonHoc: tenMonHocBody!,
				soTiet: soTietBody!,
				maLoaiMonHoc: maLoaiMonHocBody!,
			});
		});

		return NextResponse.json({
			message: 'Tạo môn học thành công',
			data: {
				maMonHoc: maMonHocBody,
				tenMonHoc: tenMonHocBody,
				soTiet: soTietBody,
				maLoaiMonHoc: maLoaiMonHocBody,
			},
		}, { status: 201 });

	} catch (error) {
		console.error('Lỗi khi tạo môn học:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi tạo môn học', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

