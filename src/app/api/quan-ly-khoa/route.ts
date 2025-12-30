import { NextResponse, type NextRequest } from 'next/server';
import { getRouteAccessController } from '@/app/auth/container';
import { getDb } from '@/app/db/drizzle';
import { khoa, nganh } from '@/db/schema';
import { eq } from 'drizzle-orm';

export const runtime = 'nodejs';

/**
 * Lấy danh sách khoa.
 * 
 * GET /api/quan-ly-khoa
 */
export async function GET(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/quan-ly-khoa';
	const accessToken = request.cookies.get('access_token')?.value;
	const routeAccessController = getRouteAccessController();

	const accessResult = await routeAccessController.checkAccess(pathname, accessToken);
	if (!accessResult.allowed) {
		if (accessResult.reason === 'UNAUTHENTICATED') {
			return NextResponse.json({ message: 'Chưa đăng nhập', code: 'UNAUTHENTICATED' }, { status: 401 });
		}
		return NextResponse.json({ message: 'Không có quyền thực hiện thao tác này', code: 'INSUFFICIENT_PERMISSIONS' }, { status: 403 });
	}

	const db = getDb();

	try {
		// 2. Truy vấn danh sách khoa
		const khoaList = await db.query.khoa.findMany();

		// 3. Format dữ liệu trả về
		const result = khoaList.map((item) => ({
			maKhoa: item.maKhoa,
			tenKhoa: item.tenKhoa,
		}));

		return NextResponse.json({
			message: 'Lấy danh sách khoa thành công',
			data: result,
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi lấy danh sách khoa:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi lấy danh sách khoa', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

/**
 * Tạo khoa mới.
 * 
 * POST /api/quan-ly-khoa
 * Body: { maKhoa, tenKhoa }
 */
export async function POST(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/quan-ly-khoa';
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
		maKhoa?: string;
		tenKhoa?: string;
	};

	try {
		body = await request.json();
	} catch {
		return NextResponse.json({ message: 'Body JSON không hợp lệ', code: 'INVALID_INPUT' }, { status: 400 });
	}

	const { maKhoa: maKhoaBody, tenKhoa: tenKhoaBody } = body;

	// Validate required fields
	const missingFields: string[] = [];
	if (typeof maKhoaBody !== 'string' || maKhoaBody.trim() === '') missingFields.push('maKhoa');
	if (typeof tenKhoaBody !== 'string' || tenKhoaBody.trim() === '') missingFields.push('tenKhoa');

	if (missingFields.length > 0) {
		return NextResponse.json(
			{ message: `Thiếu hoặc không hợp lệ các trường: ${missingFields.join(', ')}`, code: 'INVALID_INPUT' },
			{ status: 400 }
		);
	}

	const db = getDb();

	try {
		// 3. Kiểm tra mã khoa đã tồn tại chưa
		const existingKhoa = await db.query.khoa.findFirst({
			where: eq(khoa.maKhoa, maKhoaBody!),
		});

		if (existingKhoa) {
			return NextResponse.json(
				{ message: `Mã khoa '${maKhoaBody}' đã tồn tại`, code: 'DUPLICATE_MA_KHOA' },
				{ status: 400 }
			);
		}

		// 4. Thêm khoa mới
		await db.transaction(async (tx) => {
			await tx.insert(khoa).values({
				maKhoa: maKhoaBody!,
				tenKhoa: tenKhoaBody!,
			});
		});

		return NextResponse.json({
			message: 'Tạo khoa thành công',
			data: {
				maKhoa: maKhoaBody,
				tenKhoa: tenKhoaBody,
			},
		}, { status: 201 });

	} catch (error) {
		console.error('Lỗi khi tạo khoa:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi tạo khoa', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

/**
 * Cập nhật khoa.
 * 
 * PUT /api/quan-ly-khoa?maKhoa=KH001
 * Body: { tenKhoa? }
 */
export async function PUT(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/quan-ly-khoa';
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
	const maKhoaParam = searchParams.get('maKhoa')?.trim();

	if (!maKhoaParam) {
		return NextResponse.json(
			{ message: 'Thiếu mã khoa', code: 'MISSING_MA_KHOA' },
			{ status: 400 }
		);
	}

	// 3. Đọc và validate body
	let body: {
		tenKhoa?: string;
	};

	try {
		body = await request.json();
	} catch {
		return NextResponse.json({ message: 'Body JSON không hợp lệ', code: 'INVALID_INPUT' }, { status: 400 });
	}

	const { tenKhoa: tenKhoaBody } = body;

	const db = getDb();

	try {
		// 4. Tìm khoa hiện tại
		const existingKhoa = await db.query.khoa.findFirst({
			where: eq(khoa.maKhoa, maKhoaParam),
		});

		if (!existingKhoa) {
			return NextResponse.json(
				{ message: `Không tìm thấy khoa với mã '${maKhoaParam}'`, code: 'KHOA_NOT_FOUND' },
				{ status: 404 }
			);
		}

		// 5. Validate và chuẩn bị các trường cập nhật
		const updates: { tenKhoa?: string } = {};

		if (tenKhoaBody !== undefined) {
			if (typeof tenKhoaBody !== 'string' || tenKhoaBody.trim() === '') {
				return NextResponse.json(
					{ message: 'Tên khoa không hợp lệ', code: 'INVALID_TEN_KHOA' },
					{ status: 400 }
				);
			}
			updates.tenKhoa = tenKhoaBody.trim();
		}

		if (Object.keys(updates).length === 0) {
			return NextResponse.json(
				{ message: 'Không có trường nào để cập nhật', code: 'NO_UPDATES' },
				{ status: 400 }
			);
		}

		// 6. Cập nhật khoa
		await db.transaction(async (tx) => {
			await tx.update(khoa)
				.set(updates)
				.where(eq(khoa.maKhoa, maKhoaParam));
		});

		return NextResponse.json({
			message: 'Cập nhật khoa thành công',
			data: { maKhoa: maKhoaParam },
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi cập nhật khoa:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi cập nhật khoa', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

/**
 * Cập nhật một phần khoa (alias cho PUT).
 * 
 * PATCH /api/quan-ly-khoa?maKhoa=KH001
 * Body: { tenKhoa? }
 */
export async function PATCH(request: NextRequest) {
	// PATCH có logic giống PUT, gọi lại PUT
	return PUT(request);
}

/**
 * Xóa khoa.
 * 
 * DELETE /api/quan-ly-khoa?maKhoa=KH001
 */
export async function DELETE(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/quan-ly-khoa';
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
	const maKhoaParam = searchParams.get('maKhoa')?.trim();

	if (!maKhoaParam) {
		return NextResponse.json(
			{ message: 'Thiếu mã khoa', code: 'MISSING_MA_KHOA' },
			{ status: 400 }
		);
	}

	const db = getDb();

	try {
		// 3. Kiểm tra khoa tồn tại
		const existingKhoa = await db.query.khoa.findFirst({
			where: eq(khoa.maKhoa, maKhoaParam),
		});

		if (!existingKhoa) {
			return NextResponse.json(
				{ message: `Không tìm thấy khoa với mã '${maKhoaParam}'`, code: 'KHOA_NOT_FOUND' },
				{ status: 404 }
			);
		}

		// 4. Kiểm tra xem có ngành nào đang tham chiếu đến khoa này không
		const relatedNganh = await db.query.nganh.findFirst({
			where: eq(nganh.maKhoa, maKhoaParam),
		});

		if (relatedNganh) {
			return NextResponse.json(
				{ message: 'Không thể xóa khoa vì đang có ngành tham chiếu đến khoa này', code: 'HAS_RELATED_RECORDS' },
				{ status: 400 }
			);
		}

		// 5. Xóa khoa
		await db.transaction(async (tx) => {
			await tx.delete(khoa)
				.where(eq(khoa.maKhoa, maKhoaParam));
		});

		return NextResponse.json({
			message: 'Xóa khoa thành công',
			data: {
				maKhoa: maKhoaParam,
			},
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi xóa khoa:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi xóa khoa', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

