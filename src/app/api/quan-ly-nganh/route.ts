import { NextResponse, type NextRequest } from 'next/server';
import { getRouteAccessController } from '@/app/auth/container';
import { getDb } from '@/app/db/drizzle';
import { nganh, khoa, sinhVien, chuongTrinhHoc } from '@/db/schema';
import { eq } from 'drizzle-orm';

export const runtime = 'nodejs';

/**
 * Lấy danh sách ngành.
 * 
 * GET /api/quan-ly-nganh
 * Query params (optional):
 *   - maKhoa: lọc theo mã khoa
 */
export async function GET(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/quan-ly-nganh';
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

	const db = getDb();

	try {
		// 3. Xây dựng điều kiện lọc
		let whereCondition = undefined;

		if (maKhoaParam) {
			whereCondition = eq(nganh.maKhoa, maKhoaParam);
		}

		// 4. Truy vấn danh sách ngành
		const nganhList = await db.query.nganh.findMany({
			where: whereCondition,
			with: {
				khoa: true,
			},
		});

		// 5. Format dữ liệu trả về
		const result = nganhList.map((item) => ({
			maNganh: item.maNganh,
			tenNganh: item.tenNganh,
			maKhoa: item.maKhoa,
			khoa: item.khoa ? {
				maKhoa: item.khoa.maKhoa,
				tenKhoa: item.khoa.tenKhoa,
			} : null,
		}));

		return NextResponse.json({
			message: 'Lấy danh sách ngành thành công',
			data: result,
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi lấy danh sách ngành:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi lấy danh sách ngành', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

/**
 * Tạo ngành mới.
 * 
 * POST /api/quan-ly-nganh
 * Body: { maNganh, maKhoa, tenNganh }
 */
export async function POST(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/quan-ly-nganh';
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
		maNganh?: string;
		maKhoa?: string;
		tenNganh?: string;
	};

	try {
		body = await request.json();
	} catch {
		return NextResponse.json({ message: 'Body JSON không hợp lệ', code: 'INVALID_INPUT' }, { status: 400 });
	}

	const { maNganh: maNganhBody, maKhoa: maKhoaBody, tenNganh: tenNganhBody } = body;

	// Validate required fields
	const missingFields: string[] = [];
	if (typeof maNganhBody !== 'string' || maNganhBody.trim() === '') missingFields.push('maNganh');
	if (typeof maKhoaBody !== 'string' || maKhoaBody.trim() === '') missingFields.push('maKhoa');
	if (typeof tenNganhBody !== 'string' || tenNganhBody.trim() === '') missingFields.push('tenNganh');

	if (missingFields.length > 0) {
		return NextResponse.json(
			{ message: `Thiếu hoặc không hợp lệ các trường: ${missingFields.join(', ')}`, code: 'INVALID_INPUT' },
			{ status: 400 }
		);
	}

	const db = getDb();

	try {
		// 3. Kiểm tra mã khoa tồn tại
		const existingKhoa = await db.query.khoa.findFirst({
			where: eq(khoa.maKhoa, maKhoaBody!),
		});

		if (!existingKhoa) {
			return NextResponse.json(
				{ message: `Không tìm thấy khoa với mã '${maKhoaBody}'`, code: 'KHOA_NOT_FOUND' },
				{ status: 404 }
			);
		}

		// 4. Kiểm tra mã ngành đã tồn tại chưa
		const existingNganh = await db.query.nganh.findFirst({
			where: eq(nganh.maNganh, maNganhBody!),
		});

		if (existingNganh) {
			return NextResponse.json(
				{ message: `Mã ngành '${maNganhBody}' đã tồn tại`, code: 'DUPLICATE_MA_NGANH' },
				{ status: 400 }
			);
		}

		// 5. Thêm ngành mới
		await db.transaction(async (tx) => {
			await tx.insert(nganh).values({
				maNganh: maNganhBody!,
				maKhoa: maKhoaBody!,
				tenNganh: tenNganhBody!,
			});
		});

		return NextResponse.json({
			message: 'Tạo ngành thành công',
			data: {
				maNganh: maNganhBody,
				maKhoa: maKhoaBody,
				tenNganh: tenNganhBody,
			},
		}, { status: 201 });

	} catch (error) {
		console.error('Lỗi khi tạo ngành:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi tạo ngành', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

/**
 * Cập nhật ngành.
 * 
 * PUT /api/quan-ly-nganh?maNganh=NG001
 * Body: { maKhoa?, tenNganh? }
 */
export async function PUT(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/quan-ly-nganh';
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
	const maNganhParam = searchParams.get('maNganh')?.trim();

	if (!maNganhParam) {
		return NextResponse.json(
			{ message: 'Thiếu mã ngành', code: 'MISSING_MA_NGANH' },
			{ status: 400 }
		);
	}

	// 3. Đọc và validate body
	let body: {
		maKhoa?: string;
		tenNganh?: string;
	};

	try {
		body = await request.json();
	} catch {
		return NextResponse.json({ message: 'Body JSON không hợp lệ', code: 'INVALID_INPUT' }, { status: 400 });
	}

	const { maKhoa: maKhoaBody, tenNganh: tenNganhBody } = body;

	const db = getDb();

	try {
		// 4. Tìm ngành hiện tại
		const existingNganh = await db.query.nganh.findFirst({
			where: eq(nganh.maNganh, maNganhParam),
		});

		if (!existingNganh) {
			return NextResponse.json(
				{ message: `Không tìm thấy ngành với mã '${maNganhParam}'`, code: 'NGANH_NOT_FOUND' },
				{ status: 404 }
			);
		}

		// 5. Validate và chuẩn bị các trường cập nhật
		const updates: { maKhoa?: string; tenNganh?: string } = {};

		if (maKhoaBody !== undefined) {
			if (typeof maKhoaBody !== 'string' || maKhoaBody.trim() === '') {
				return NextResponse.json(
					{ message: 'Mã khoa không hợp lệ', code: 'INVALID_MA_KHOA' },
					{ status: 400 }
				);
			}

			// Kiểm tra khoa tồn tại
			const existingKhoa = await db.query.khoa.findFirst({
				where: eq(khoa.maKhoa, maKhoaBody.trim()),
			});

			if (!existingKhoa) {
				return NextResponse.json(
					{ message: `Không tìm thấy khoa với mã '${maKhoaBody}'`, code: 'KHOA_NOT_FOUND' },
					{ status: 404 }
				);
			}

			updates.maKhoa = maKhoaBody.trim();
		}

		if (tenNganhBody !== undefined) {
			if (typeof tenNganhBody !== 'string' || tenNganhBody.trim() === '') {
				return NextResponse.json(
					{ message: 'Tên ngành không hợp lệ', code: 'INVALID_TEN_NGANH' },
					{ status: 400 }
				);
			}
			updates.tenNganh = tenNganhBody.trim();
		}

		if (Object.keys(updates).length === 0) {
			return NextResponse.json(
				{ message: 'Không có trường nào để cập nhật', code: 'NO_UPDATES' },
				{ status: 400 }
			);
		}

		// 6. Cập nhật ngành
		await db.transaction(async (tx) => {
			await tx.update(nganh)
				.set(updates)
				.where(eq(nganh.maNganh, maNganhParam));
		});

		return NextResponse.json({
			message: 'Cập nhật ngành thành công',
			data: { maNganh: maNganhParam },
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi cập nhật ngành:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi cập nhật ngành', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

/**
 * Cập nhật một phần ngành (alias cho PUT).
 * 
 * PATCH /api/quan-ly-nganh?maNganh=NG001
 * Body: { maKhoa?, tenNganh? }
 */
export async function PATCH(request: NextRequest) {
	// PATCH có logic giống PUT, gọi lại PUT
	return PUT(request);
}

/**
 * Xóa ngành.
 * 
 * DELETE /api/quan-ly-nganh?maNganh=NG001
 */
export async function DELETE(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/quan-ly-nganh';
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
	const maNganhParam = searchParams.get('maNganh')?.trim();

	if (!maNganhParam) {
		return NextResponse.json(
			{ message: 'Thiếu mã ngành', code: 'MISSING_MA_NGANH' },
			{ status: 400 }
		);
	}

	const db = getDb();

	try {
		// 3. Kiểm tra ngành tồn tại
		const existingNganh = await db.query.nganh.findFirst({
			where: eq(nganh.maNganh, maNganhParam),
		});

		if (!existingNganh) {
			return NextResponse.json(
				{ message: `Không tìm thấy ngành với mã '${maNganhParam}'`, code: 'NGANH_NOT_FOUND' },
				{ status: 404 }
			);
		}

		// 4. Kiểm tra xem có sinh viên nào đang tham chiếu đến ngành này không
		const relatedSinhVien = await db.query.sinhVien.findFirst({
			where: eq(sinhVien.maNganh, maNganhParam),
		});

		if (relatedSinhVien) {
			return NextResponse.json(
				{ message: 'Không thể xóa ngành vì đang có sinh viên tham chiếu đến ngành này', code: 'HAS_RELATED_RECORDS' },
				{ status: 400 }
			);
		}

		// 5. Kiểm tra xem có chương trình học nào đang tham chiếu đến ngành này không
		const relatedChuongTrinhHoc = await db.query.chuongTrinhHoc.findFirst({
			where: eq(chuongTrinhHoc.maNganh, maNganhParam),
		});

		if (relatedChuongTrinhHoc) {
			return NextResponse.json(
				{ message: 'Không thể xóa ngành vì đang có chương trình học tham chiếu đến ngành này', code: 'HAS_RELATED_RECORDS' },
				{ status: 400 }
			);
		}

		// 6. Xóa ngành
		await db.transaction(async (tx) => {
			await tx.delete(nganh)
				.where(eq(nganh.maNganh, maNganhParam));
		});

		return NextResponse.json({
			message: 'Xóa ngành thành công',
			data: {
				maNganh: maNganhParam,
			},
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi xóa ngành:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi xóa ngành', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

