import { NextResponse, type NextRequest } from 'next/server';
import { getRouteAccessController } from '@/app/auth/container';
import { getDb } from '@/app/db/drizzle';
import { xaPhuong, sinhVien, tinhThanh } from '@/db/schema';
import { eq, asc, ilike, and, SQL } from 'drizzle-orm';

export const runtime = 'nodejs';

/**
 * Lấy danh sách xã/phường.
 * 
 * GET /api/quan-ly-xa-phuong
 * Query params:
 *   - maTinhThanh: lọc theo mã tỉnh thành (chính xác)
 *   - search: tìm kiếm theo tên xã phường (gần đúng)
 */
export async function GET(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/quan-ly-xa-phuong';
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
	const searchParam = searchParams.get('search')?.trim();

	const db = getDb();

	try {
		// 3. Xây dựng filter conditions
		const filters: SQL[] = [];

		if (maTinhThanhParam) {
			filters.push(eq(xaPhuong.maTinhThanh, maTinhThanhParam));
		}

		if (searchParam) {
			filters.push(ilike(xaPhuong.tenXaPhuong, `%${searchParam}%`));
		}

		const result = await db.query.xaPhuong.findMany({
			where: filters.length > 0 ? and(...filters) : undefined,
			orderBy: asc(xaPhuong.tenXaPhuong),
			with: {
				tinhThanh: true,
			},
		});

		const data = result.map((x) => ({
			maXaPhuong: x.maXaPhuong,
			tenXaPhuong: x.tenXaPhuong,
			vungSauVungXa: x.vungSauVungXa,
			tinhThanh: x.tinhThanh ? {
				maTinhThanh: x.tinhThanh.maTinhThanh,
				tenTinhThanh: x.tinhThanh.tenTinhThanh,
			} : null,
		}));

		return NextResponse.json({
			message: 'Lấy danh sách xã/phường thành công',
			data,
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi lấy danh sách xã/phường:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi lấy danh sách xã/phường', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

/**
 * Tạo xã/phường mới.
 * 
 * POST /api/quan-ly-xa-phuong
 * Body: { maXaPhuong, tenXaPhuong, maTinhThanh, vungSauVungXa }
 */
export async function POST(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/quan-ly-xa-phuong';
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
		maXaPhuong?: string;
		tenXaPhuong?: string;
		maTinhThanh?: string;
		vungSauVungXa?: boolean;
	};

	try {
		body = await request.json();
	} catch {
		return NextResponse.json({ message: 'Body JSON không hợp lệ', code: 'INVALID_INPUT' }, { status: 400 });
	}

	const { maXaPhuong: maXaPhuongBody, tenXaPhuong: tenXaPhuongBody, maTinhThanh: maTinhThanhBody, vungSauVungXa: vungSauVungXaBody } = body;

	// Validate required fields
	const missingFields: string[] = [];
	if (typeof maXaPhuongBody !== 'string' || maXaPhuongBody.trim() === '') missingFields.push('maXaPhuong');
	if (typeof tenXaPhuongBody !== 'string' || tenXaPhuongBody.trim() === '') missingFields.push('tenXaPhuong');
	if (typeof maTinhThanhBody !== 'string' || maTinhThanhBody.trim() === '') missingFields.push('maTinhThanh');
	if (typeof vungSauVungXaBody !== 'boolean') missingFields.push('vungSauVungXa');

	if (missingFields.length > 0) {
		return NextResponse.json(
			{ message: `Thiếu hoặc không hợp lệ các trường: ${missingFields.join(', ')}`, code: 'INVALID_INPUT' },
			{ status: 400 }
		);
	}

	const db = getDb();

	try {
		// 3. Kiểm tra mã tỉnh thành tồn tại
		const existingTinhThanh = await db.query.tinhThanh.findFirst({
			where: eq(tinhThanh.maTinhThanh, maTinhThanhBody!),
		});

		if (!existingTinhThanh) {
			return NextResponse.json(
				{ message: `Không tìm thấy tỉnh thành với mã '${maTinhThanhBody}'`, code: 'TINH_THANH_NOT_FOUND' },
				{ status: 400 }
			);
		}

		// 4. Kiểm tra mã xã/phường đã tồn tại chưa
		const existingXaPhuong = await db.query.xaPhuong.findFirst({
			where: eq(xaPhuong.maXaPhuong, maXaPhuongBody!),
		});

		if (existingXaPhuong) {
			return NextResponse.json(
				{ message: `Mã xã/phường '${maXaPhuongBody}' đã tồn tại`, code: 'DUPLICATE_MA_XA_PHUONG' },
				{ status: 400 }
			);
		}

		// 5. Thêm xã/phường mới
		await db.transaction(async (tx) => {
			await tx.insert(xaPhuong).values({
				maXaPhuong: maXaPhuongBody!,
				tenXaPhuong: tenXaPhuongBody!,
				maTinhThanh: maTinhThanhBody!,
				vungSauVungXa: vungSauVungXaBody!,
			});
		});

		return NextResponse.json({
			message: 'Tạo xã/phường thành công',
			data: {
				maXaPhuong: maXaPhuongBody,
				tenXaPhuong: tenXaPhuongBody,
				maTinhThanh: maTinhThanhBody,
				vungSauVungXa: vungSauVungXaBody,
			},
		}, { status: 201 });

	} catch (error) {
		console.error('Lỗi khi tạo xã/phường:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi tạo xã/phường', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

/**
 * Cập nhật xã/phường.
 * 
 * PUT /api/quan-ly-xa-phuong?maXaPhuong=XP001
 * Body: { tenXaPhuong?, maTinhThanh?, vungSauVungXa? }
 */
export async function PUT(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/quan-ly-xa-phuong';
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
	const maXaPhuongParam = searchParams.get('maXaPhuong')?.trim();

	if (!maXaPhuongParam) {
		return NextResponse.json(
			{ message: 'Thiếu mã xã/phường', code: 'MISSING_MA_XA_PHUONG' },
			{ status: 400 }
		);
	}

	// 3. Đọc và validate body
	let body: {
		tenXaPhuong?: string;
		maTinhThanh?: string;
		vungSauVungXa?: boolean;
	};

	try {
		body = await request.json();
	} catch {
		return NextResponse.json({ message: 'Body JSON không hợp lệ', code: 'INVALID_INPUT' }, { status: 400 });
	}

	const { tenXaPhuong: tenXaPhuongBody, maTinhThanh: maTinhThanhBody, vungSauVungXa: vungSauVungXaBody } = body;

	const db = getDb();

	try {
		// 4. Tìm xã/phường hiện tại
		const existingXaPhuong = await db.query.xaPhuong.findFirst({
			where: eq(xaPhuong.maXaPhuong, maXaPhuongParam),
		});

		if (!existingXaPhuong) {
			return NextResponse.json(
				{ message: `Không tìm thấy xã/phường với mã '${maXaPhuongParam}'`, code: 'XA_PHUONG_NOT_FOUND' },
				{ status: 404 }
			);
		}

		// 5. Validate và chuẩn bị các trường cập nhật
		const updates: { tenXaPhuong?: string; maTinhThanh?: string; vungSauVungXa?: boolean } = {};

		if (tenXaPhuongBody !== undefined) {
			if (typeof tenXaPhuongBody !== 'string' || tenXaPhuongBody.trim() === '') {
				return NextResponse.json(
					{ message: 'Tên xã/phường không hợp lệ', code: 'INVALID_TEN_XA_PHUONG' },
					{ status: 400 }
				);
			}
			updates.tenXaPhuong = tenXaPhuongBody.trim();
		}

		if (maTinhThanhBody !== undefined) {
			if (typeof maTinhThanhBody !== 'string' || maTinhThanhBody.trim() === '') {
				return NextResponse.json(
					{ message: 'Mã tỉnh thành không hợp lệ', code: 'INVALID_MA_TINH_THANH' },
					{ status: 400 }
				);
			}
			// Kiểm tra tỉnh thành tồn tại
			const existingTinhThanh = await db.query.tinhThanh.findFirst({
				where: eq(tinhThanh.maTinhThanh, maTinhThanhBody.trim()),
			});

			if (!existingTinhThanh) {
				return NextResponse.json(
					{ message: `Không tìm thấy tỉnh thành với mã '${maTinhThanhBody}'`, code: 'TINH_THANH_NOT_FOUND' },
					{ status: 400 }
				);
			}
			updates.maTinhThanh = maTinhThanhBody.trim();
		}

		if (vungSauVungXaBody !== undefined) {
			if (typeof vungSauVungXaBody !== 'boolean') {
				return NextResponse.json(
					{ message: 'Vùng sâu vùng xa không hợp lệ', code: 'INVALID_VUNG_SAU_VUNG_XA' },
					{ status: 400 }
				);
			}
			updates.vungSauVungXa = vungSauVungXaBody;
		}

		if (Object.keys(updates).length === 0) {
			return NextResponse.json(
				{ message: 'Không có trường nào để cập nhật', code: 'NO_UPDATES' },
				{ status: 400 }
			);
		}

		// 6. Cập nhật xã/phường
		await db.transaction(async (tx) => {
			await tx.update(xaPhuong)
				.set(updates)
				.where(eq(xaPhuong.maXaPhuong, maXaPhuongParam));
		});

		return NextResponse.json({
			message: 'Cập nhật xã/phường thành công',
			data: { maXaPhuong: maXaPhuongParam },
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi cập nhật xã/phường:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi cập nhật xã/phường', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

/**
 * Cập nhật một phần xã/phường (alias cho PUT).
 * 
 * PATCH /api/quan-ly-xa-phuong?maXaPhuong=XP001
 * Body: { tenXaPhuong?, maTinhThanh?, vungSauVungXa? }
 */
export async function PATCH(request: NextRequest) {
	// PATCH có logic giống PUT, gọi lại PUT
	return PUT(request);
}

/**
 * Xóa xã/phường.
 * 
 * DELETE /api/quan-ly-xa-phuong?maXaPhuong=XP001
 */
export async function DELETE(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/quan-ly-xa-phuong';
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
	const maXaPhuongParam = searchParams.get('maXaPhuong')?.trim();

	if (!maXaPhuongParam) {
		return NextResponse.json(
			{ message: 'Thiếu mã xã/phường', code: 'MISSING_MA_XA_PHUONG' },
			{ status: 400 }
		);
	}

	const db = getDb();

	try {
		// 3. Kiểm tra xã/phường tồn tại
		const existingXaPhuong = await db.query.xaPhuong.findFirst({
			where: eq(xaPhuong.maXaPhuong, maXaPhuongParam),
		});

		if (!existingXaPhuong) {
			return NextResponse.json(
				{ message: `Không tìm thấy xã/phường với mã '${maXaPhuongParam}'`, code: 'XA_PHUONG_NOT_FOUND' },
				{ status: 404 }
			);
		}

		// 4. Kiểm tra xem có sinh viên nào đang tham chiếu đến xã/phường này không
		const relatedSinhVien = await db.query.sinhVien.findFirst({
			where: eq(sinhVien.maXaPhuongQueQuan, maXaPhuongParam),
		});

		if (relatedSinhVien) {
			return NextResponse.json(
				{ message: 'Không thể xóa xã/phường vì đang có sinh viên tham chiếu đến xã/phường này', code: 'HAS_RELATED_RECORDS' },
				{ status: 400 }
			);
		}

		// 5. Xóa xã/phường
		await db.transaction(async (tx) => {
			await tx.delete(xaPhuong)
				.where(eq(xaPhuong.maXaPhuong, maXaPhuongParam));
		});

		return NextResponse.json({
			message: 'Xóa xã/phường thành công',
			data: {
				maXaPhuong: maXaPhuongParam,
			},
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi xóa xã/phường:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi xóa xã/phường', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

