import { NextResponse, type NextRequest } from 'next/server';
import { getRouteAccessController } from '@/app/auth/container';
import { getDb } from '@/app/db/drizzle';
import { tinhThanh, xaPhuong } from '@/db/schema';
import { eq, asc } from 'drizzle-orm';

export const runtime = 'nodejs';

/**
 * Lấy danh sách tỉnh thành.
 * 
 * GET /api/quan-ly-tinh-thanh
 */
export async function GET(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/quan-ly-tinh-thanh';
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
		// 2. Truy vấn danh sách tỉnh thành
		const tinhThanhList = await db.query.tinhThanh.findMany({
			orderBy: asc(tinhThanh.tenTinhThanh),
		});

		// 3. Format dữ liệu trả về
		const result = tinhThanhList.map((item) => ({
			maTinhThanh: item.maTinhThanh,
			tenTinhThanh: item.tenTinhThanh,
		}));

		return NextResponse.json({
			message: 'Lấy danh sách tỉnh thành thành công',
			data: result,
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi lấy danh sách tỉnh thành:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi lấy danh sách tỉnh thành', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

/**
 * Tạo tỉnh thành mới.
 * 
 * POST /api/quan-ly-tinh-thanh
 * Body: { maTinhThanh, tenTinhThanh }
 */
export async function POST(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/quan-ly-tinh-thanh';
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
		maTinhThanh?: string;
		tenTinhThanh?: string;
	};

	try {
		body = await request.json();
	} catch {
		return NextResponse.json({ message: 'Body JSON không hợp lệ', code: 'INVALID_INPUT' }, { status: 400 });
	}

	const { maTinhThanh: maTinhThanhBody, tenTinhThanh: tenTinhThanhBody } = body;

	// Validate required fields
	const missingFields: string[] = [];
	if (typeof maTinhThanhBody !== 'string' || maTinhThanhBody.trim() === '') missingFields.push('maTinhThanh');
	if (typeof tenTinhThanhBody !== 'string' || tenTinhThanhBody.trim() === '') missingFields.push('tenTinhThanh');

	if (missingFields.length > 0) {
		return NextResponse.json(
			{ message: `Thiếu hoặc không hợp lệ các trường: ${missingFields.join(', ')}`, code: 'INVALID_INPUT' },
			{ status: 400 }
		);
	}

	const db = getDb();

	try {
		// 3. Kiểm tra mã tỉnh thành đã tồn tại chưa
		const existingTinhThanh = await db.query.tinhThanh.findFirst({
			where: eq(tinhThanh.maTinhThanh, maTinhThanhBody!),
		});

		if (existingTinhThanh) {
			return NextResponse.json(
				{ message: `Mã tỉnh thành '${maTinhThanhBody}' đã tồn tại`, code: 'DUPLICATE_MA_TINH_THANH' },
				{ status: 400 }
			);
		}

		// 4. Thêm tỉnh thành mới
		await db.transaction(async (tx) => {
			await tx.insert(tinhThanh).values({
				maTinhThanh: maTinhThanhBody!,
				tenTinhThanh: tenTinhThanhBody!,
			});
		});

		return NextResponse.json({
			message: 'Tạo tỉnh thành thành công',
			data: {
				maTinhThanh: maTinhThanhBody,
				tenTinhThanh: tenTinhThanhBody,
			},
		}, { status: 201 });

	} catch (error) {
		console.error('Lỗi khi tạo tỉnh thành:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi tạo tỉnh thành', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

/**
 * Cập nhật tỉnh thành.
 * 
 * PUT /api/quan-ly-tinh-thanh?maTinhThanh=TT001
 * Body: { tenTinhThanh? }
 */
export async function PUT(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/quan-ly-tinh-thanh';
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
	const maTinhThanhParam = searchParams.get('maTinhThanh')?.trim();

	if (!maTinhThanhParam) {
		return NextResponse.json(
			{ message: 'Thiếu mã tỉnh thành', code: 'MISSING_MA_TINH_THANH' },
			{ status: 400 }
		);
	}

	// 3. Đọc và validate body
	let body: {
		tenTinhThanh?: string;
	};

	try {
		body = await request.json();
	} catch {
		return NextResponse.json({ message: 'Body JSON không hợp lệ', code: 'INVALID_INPUT' }, { status: 400 });
	}

	const { tenTinhThanh: tenTinhThanhBody } = body;

	const db = getDb();

	try {
		// 4. Tìm tỉnh thành hiện tại
		const existingTinhThanh = await db.query.tinhThanh.findFirst({
			where: eq(tinhThanh.maTinhThanh, maTinhThanhParam),
		});

		if (!existingTinhThanh) {
			return NextResponse.json(
				{ message: `Không tìm thấy tỉnh thành với mã '${maTinhThanhParam}'`, code: 'TINH_THANH_NOT_FOUND' },
				{ status: 404 }
			);
		}

		// 5. Validate và chuẩn bị các trường cập nhật
		const updates: { tenTinhThanh?: string } = {};

		if (tenTinhThanhBody !== undefined) {
			if (typeof tenTinhThanhBody !== 'string' || tenTinhThanhBody.trim() === '') {
				return NextResponse.json(
					{ message: 'Tên tỉnh thành không hợp lệ', code: 'INVALID_TEN_TINH_THANH' },
					{ status: 400 }
				);
			}
			updates.tenTinhThanh = tenTinhThanhBody.trim();
		}

		if (Object.keys(updates).length === 0) {
			return NextResponse.json(
				{ message: 'Không có trường nào để cập nhật', code: 'NO_UPDATES' },
				{ status: 400 }
			);
		}

		// 6. Cập nhật tỉnh thành
		await db.transaction(async (tx) => {
			await tx.update(tinhThanh)
				.set(updates)
				.where(eq(tinhThanh.maTinhThanh, maTinhThanhParam));
		});

		return NextResponse.json({
			message: 'Cập nhật tỉnh thành thành công',
			data: { maTinhThanh: maTinhThanhParam },
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi cập nhật tỉnh thành:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi cập nhật tỉnh thành', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

/**
 * Cập nhật một phần tỉnh thành (alias cho PUT).
 * 
 * PATCH /api/quan-ly-tinh-thanh?maTinhThanh=TT001
 * Body: { tenTinhThanh? }
 */
export async function PATCH(request: NextRequest) {
	// PATCH có logic giống PUT, gọi lại PUT
	return PUT(request);
}

/**
 * Xóa tỉnh thành.
 * 
 * DELETE /api/quan-ly-tinh-thanh?maTinhThanh=TT001
 */
export async function DELETE(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/quan-ly-tinh-thanh';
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
	const maTinhThanhParam = searchParams.get('maTinhThanh')?.trim();

	if (!maTinhThanhParam) {
		return NextResponse.json(
			{ message: 'Thiếu mã tỉnh thành', code: 'MISSING_MA_TINH_THANH' },
			{ status: 400 }
		);
	}

	const db = getDb();

	try {
		// 3. Kiểm tra tỉnh thành tồn tại
		const existingTinhThanh = await db.query.tinhThanh.findFirst({
			where: eq(tinhThanh.maTinhThanh, maTinhThanhParam),
		});

		if (!existingTinhThanh) {
			return NextResponse.json(
				{ message: `Không tìm thấy tỉnh thành với mã '${maTinhThanhParam}'`, code: 'TINH_THANH_NOT_FOUND' },
				{ status: 404 }
			);
		}

		// 4. Kiểm tra xem có xã/phường nào đang tham chiếu đến tỉnh thành này không
		const relatedXaPhuong = await db.query.xaPhuong.findFirst({
			where: eq(xaPhuong.maTinhThanh, maTinhThanhParam),
		});

		if (relatedXaPhuong) {
			return NextResponse.json(
				{ message: 'Không thể xóa tỉnh thành vì đang có xã/phường tham chiếu đến tỉnh thành này', code: 'HAS_RELATED_RECORDS' },
				{ status: 400 }
			);
		}

		// 5. Xóa tỉnh thành
		await db.transaction(async (tx) => {
			await tx.delete(tinhThanh)
				.where(eq(tinhThanh.maTinhThanh, maTinhThanhParam));
		});

		return NextResponse.json({
			message: 'Xóa tỉnh thành thành công',
			data: {
				maTinhThanh: maTinhThanhParam,
			},
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi xóa tỉnh thành:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi xóa tỉnh thành', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

