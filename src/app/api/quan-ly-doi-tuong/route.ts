import { NextResponse, type NextRequest } from 'next/server';
import { getRouteAccessController } from '@/app/auth/container';
import { getDb } from '@/app/db/drizzle';
import { doiTuong, sinhVien } from '@/db/schema';
import { eq, asc } from 'drizzle-orm';

export const runtime = 'nodejs';

/**
 * Lấy danh sách đối tượng.
 * 
 * GET /api/quan-ly-doi-tuong
 */
export async function GET(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/quan-ly-doi-tuong';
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
		// 2. Truy vấn danh sách đối tượng
		const doiTuongList = await db.query.doiTuong.findMany({
			orderBy: asc(doiTuong.tenDoiTuong),
		});

		// 3. Format dữ liệu trả về
		const result = doiTuongList.map((item) => ({
			maDoiTuong: item.maDoiTuong,
			tenDoiTuong: item.tenDoiTuong,
			tiLeGiamHocPhi: item.tiLeGiamHocPhi,
		}));

		return NextResponse.json({
			message: 'Lấy danh sách đối tượng thành công',
			data: result,
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi lấy danh sách đối tượng:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi lấy danh sách đối tượng', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

/**
 * Tạo đối tượng mới.
 * 
 * POST /api/quan-ly-doi-tuong
 * Body: { maDoiTuong, tenDoiTuong, tiLeGiamHocPhi }
 */
export async function POST(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/quan-ly-doi-tuong';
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
		maDoiTuong?: string;
		tenDoiTuong?: string;
		tiLeGiamHocPhi?: number;
	};

	try {
		body = await request.json();
	} catch {
		return NextResponse.json({ message: 'Body JSON không hợp lệ', code: 'INVALID_INPUT' }, { status: 400 });
	}

	const { maDoiTuong: maDoiTuongBody, tenDoiTuong: tenDoiTuongBody, tiLeGiamHocPhi: tiLeGiamHocPhiBody } = body;

	// Validate required fields
	const missingFields: string[] = [];
	if (typeof maDoiTuongBody !== 'string' || maDoiTuongBody.trim() === '') missingFields.push('maDoiTuong');
	if (typeof tenDoiTuongBody !== 'string' || tenDoiTuongBody.trim() === '') missingFields.push('tenDoiTuong');
	if (typeof tiLeGiamHocPhiBody !== 'number') missingFields.push('tiLeGiamHocPhi');

	if (missingFields.length > 0) {
		return NextResponse.json(
			{ message: `Thiếu hoặc không hợp lệ các trường: ${missingFields.join(', ')}`, code: 'INVALID_INPUT' },
			{ status: 400 }
		);
	}

	// Validate tiLeGiamHocPhi range (0-100)
	if (tiLeGiamHocPhiBody! < 0 || tiLeGiamHocPhiBody! > 100) {
		return NextResponse.json(
			{ message: 'Tỷ lệ giảm học phí phải nằm trong khoảng 0-100', code: 'INVALID_TI_LE_GIAM_HOC_PHI' },
			{ status: 400 }
		);
	}

	const db = getDb();

	try {
		// 3. Kiểm tra mã đối tượng đã tồn tại chưa
		const existingDoiTuong = await db.query.doiTuong.findFirst({
			where: eq(doiTuong.maDoiTuong, maDoiTuongBody!),
		});

		if (existingDoiTuong) {
			return NextResponse.json(
				{ message: `Mã đối tượng '${maDoiTuongBody}' đã tồn tại`, code: 'DUPLICATE_MA_DOI_TUONG' },
				{ status: 400 }
			);
		}

		// 4. Thêm đối tượng mới
		await db.transaction(async (tx) => {
			await tx.insert(doiTuong).values({
				maDoiTuong: maDoiTuongBody!,
				tenDoiTuong: tenDoiTuongBody!,
				tiLeGiamHocPhi: tiLeGiamHocPhiBody!,
			});
		});

		return NextResponse.json({
			message: 'Tạo đối tượng thành công',
			data: {
				maDoiTuong: maDoiTuongBody,
				tenDoiTuong: tenDoiTuongBody,
				tiLeGiamHocPhi: tiLeGiamHocPhiBody,
			},
		}, { status: 201 });

	} catch (error) {
		console.error('Lỗi khi tạo đối tượng:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi tạo đối tượng', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

/**
 * Cập nhật đối tượng.
 * 
 * PUT /api/quan-ly-doi-tuong?maDoiTuong=DT001
 * Body: { tenDoiTuong?, tiLeGiamHocPhi? }
 */
export async function PUT(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/quan-ly-doi-tuong';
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
	const maDoiTuongParam = searchParams.get('maDoiTuong')?.trim();

	if (!maDoiTuongParam) {
		return NextResponse.json(
			{ message: 'Thiếu mã đối tượng', code: 'MISSING_MA_DOI_TUONG' },
			{ status: 400 }
		);
	}

	// 3. Đọc và validate body
	let body: {
		tenDoiTuong?: string;
		tiLeGiamHocPhi?: number;
	};

	try {
		body = await request.json();
	} catch {
		return NextResponse.json({ message: 'Body JSON không hợp lệ', code: 'INVALID_INPUT' }, { status: 400 });
	}

	const { tenDoiTuong: tenDoiTuongBody, tiLeGiamHocPhi: tiLeGiamHocPhiBody } = body;

	const db = getDb();

	try {
		// 4. Tìm đối tượng hiện tại
		const existingDoiTuong = await db.query.doiTuong.findFirst({
			where: eq(doiTuong.maDoiTuong, maDoiTuongParam),
		});

		if (!existingDoiTuong) {
			return NextResponse.json(
				{ message: `Không tìm thấy đối tượng với mã '${maDoiTuongParam}'`, code: 'DOI_TUONG_NOT_FOUND' },
				{ status: 404 }
			);
		}

		// 5. Validate và chuẩn bị các trường cập nhật
		const updates: { tenDoiTuong?: string; tiLeGiamHocPhi?: number } = {};

		if (tenDoiTuongBody !== undefined) {
			if (typeof tenDoiTuongBody !== 'string' || tenDoiTuongBody.trim() === '') {
				return NextResponse.json(
					{ message: 'Tên đối tượng không hợp lệ', code: 'INVALID_TEN_DOI_TUONG' },
					{ status: 400 }
				);
			}
			updates.tenDoiTuong = tenDoiTuongBody.trim();
		}

		if (tiLeGiamHocPhiBody !== undefined) {
			if (typeof tiLeGiamHocPhiBody !== 'number') {
				return NextResponse.json(
					{ message: 'Tỷ lệ giảm học phí không hợp lệ', code: 'INVALID_TI_LE_GIAM_HOC_PHI' },
					{ status: 400 }
				);
			}
			if (tiLeGiamHocPhiBody < 0 || tiLeGiamHocPhiBody > 100) {
				return NextResponse.json(
					{ message: 'Tỷ lệ giảm học phí phải nằm trong khoảng 0-100', code: 'INVALID_TI_LE_GIAM_HOC_PHI' },
					{ status: 400 }
				);
			}
			updates.tiLeGiamHocPhi = tiLeGiamHocPhiBody;
		}

		if (Object.keys(updates).length === 0) {
			return NextResponse.json(
				{ message: 'Không có trường nào để cập nhật', code: 'NO_UPDATES' },
				{ status: 400 }
			);
		}

		// 6. Cập nhật đối tượng
		await db.transaction(async (tx) => {
			await tx.update(doiTuong)
				.set(updates)
				.where(eq(doiTuong.maDoiTuong, maDoiTuongParam));
		});

		return NextResponse.json({
			message: 'Cập nhật đối tượng thành công',
			data: { maDoiTuong: maDoiTuongParam },
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi cập nhật đối tượng:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi cập nhật đối tượng', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

/**
 * Cập nhật một phần đối tượng (alias cho PUT).
 * 
 * PATCH /api/quan-ly-doi-tuong?maDoiTuong=DT001
 * Body: { tenDoiTuong?, tiLeGiamHocPhi? }
 */
export async function PATCH(request: NextRequest) {
	// PATCH có logic giống PUT, gọi lại PUT
	return PUT(request);
}

/**
 * Xóa đối tượng.
 * 
 * DELETE /api/quan-ly-doi-tuong?maDoiTuong=DT001
 */
export async function DELETE(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/quan-ly-doi-tuong';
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
	const maDoiTuongParam = searchParams.get('maDoiTuong')?.trim();

	if (!maDoiTuongParam) {
		return NextResponse.json(
			{ message: 'Thiếu mã đối tượng', code: 'MISSING_MA_DOI_TUONG' },
			{ status: 400 }
		);
	}

	const db = getDb();

	try {
		// 3. Kiểm tra đối tượng tồn tại
		const existingDoiTuong = await db.query.doiTuong.findFirst({
			where: eq(doiTuong.maDoiTuong, maDoiTuongParam),
		});

		if (!existingDoiTuong) {
			return NextResponse.json(
				{ message: `Không tìm thấy đối tượng với mã '${maDoiTuongParam}'`, code: 'DOI_TUONG_NOT_FOUND' },
				{ status: 404 }
			);
		}

		// 4. Kiểm tra xem có sinh viên nào đang tham chiếu đến đối tượng này không
		const relatedSinhVien = await db.query.sinhVien.findFirst({
			where: eq(sinhVien.maDoiTuong, maDoiTuongParam),
		});

		if (relatedSinhVien) {
			return NextResponse.json(
				{ message: 'Không thể xóa đối tượng vì đang có sinh viên tham chiếu đến đối tượng này', code: 'HAS_RELATED_RECORDS' },
				{ status: 400 }
			);
		}

		// 5. Xóa đối tượng
		await db.transaction(async (tx) => {
			await tx.delete(doiTuong)
				.where(eq(doiTuong.maDoiTuong, maDoiTuongParam));
		});

		return NextResponse.json({
			message: 'Xóa đối tượng thành công',
			data: {
				maDoiTuong: maDoiTuongParam,
			},
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi xóa đối tượng:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi xóa đối tượng', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

