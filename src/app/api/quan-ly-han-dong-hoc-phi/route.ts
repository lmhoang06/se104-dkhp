import { NextResponse, type NextRequest } from 'next/server';
import { getRouteAccessController } from '@/app/auth/container';
import { getDb } from '@/app/db/drizzle';
import { hanDongHocPhi, hocKyTrongNam } from '@/db/schema';
import { eq, sql } from 'drizzle-orm';

export const runtime = 'nodejs';

/**
 * Tạo hạn đóng học phí mới.
 * 
 * POST /api/quan-ly-han-dong-hoc-phi
 * Body: { maHocKy, namHoc, thoiHanDong }
 */
export async function POST(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/quan-ly-han-dong-hoc-phi';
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
		namHoc?: number;
		thoiHanDong?: string;
	};

	try {
		body = await request.json();
	} catch {
		return NextResponse.json({ message: 'Body JSON không hợp lệ', code: 'INVALID_INPUT' }, { status: 400 });
	}

	const { maHocKy: maHocKyBody, namHoc: namHocBody, thoiHanDong: thoiHanDongBody } = body;

	// Validate required fields
	const missingFields: string[] = [];
	if (typeof maHocKyBody !== 'string' || maHocKyBody.trim() === '') missingFields.push('maHocKy');
	if (typeof namHocBody !== 'number' || namHocBody <= 0) missingFields.push('namHoc');
	if (typeof thoiHanDongBody !== 'string' || thoiHanDongBody.trim() === '') missingFields.push('thoiHanDong');

	if (missingFields.length > 0) {
		return NextResponse.json(
			{ message: `Thiếu hoặc không hợp lệ các trường: ${missingFields.join(', ')}`, code: 'INVALID_INPUT' },
			{ status: 400 }
		);
	}

	// 3. Validate thoiHanDong date
	const thoiHanDongDate = new Date(thoiHanDongBody!);
	if (isNaN(thoiHanDongDate.getTime())) {
		return NextResponse.json(
			{ message: 'Ngày hạn đóng học phí không hợp lệ', code: 'INVALID_DATE' },
			{ status: 400 }
		);
	}

	// Validate: date cannot be before current date
	const now = new Date();
	const thoiHanDongDateOnly = new Date(thoiHanDongDate.getFullYear(), thoiHanDongDate.getMonth(), thoiHanDongDate.getDate());
	const todayDateOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());

	if (thoiHanDongDateOnly < todayDateOnly) {
		return NextResponse.json(
			{ message: 'Ngày hạn đóng học phí không được trước ngày hiện tại', code: 'INVALID_DATE_PAST' },
			{ status: 400 }
		);
	}

	// Validate: year must be current year <= year <= current year + 1
	const currentYear = now.getFullYear();
	const thoiHanDongYear = thoiHanDongDate.getFullYear();

	if (thoiHanDongYear < currentYear || thoiHanDongYear > currentYear + 1) {
		return NextResponse.json(
			{ message: `Năm của ngày hạn đóng học phí phải trong khoảng ${currentYear} đến ${currentYear + 1}`, code: 'INVALID_YEAR_RANGE' },
			{ status: 400 }
		);
	}

	const db = getDb();

	try {
		// 4. Kiểm tra học kỳ tồn tại
		const existingHocKy = await db.query.hocKyTrongNam.findFirst({
			where: eq(hocKyTrongNam.maHocKy, maHocKyBody!),
		});

		if (!existingHocKy) {
			return NextResponse.json(
				{ message: `Không tìm thấy học kỳ với mã '${maHocKyBody}'`, code: 'HOC_KY_NOT_FOUND' },
				{ status: 404 }
			);
		}

		// 5. Thêm hạn đóng học phí mới
		const result = await db.transaction(async (tx) => {
			const [inserted] = await tx.insert(hanDongHocPhi).values({
				maThoiHan: sql`DEFAULT`,
				maHocKy: maHocKyBody!,
				namHoc: namHocBody!,
				thoiHanDong: thoiHanDongBody!,
			}).returning({ maThoiHan: hanDongHocPhi.maThoiHan });

			return inserted;
		});

		return NextResponse.json({
			message: 'Tạo hạn đóng học phí thành công',
			data: {
				maThoiHan: result.maThoiHan,
				maHocKy: maHocKyBody,
				namHoc: namHocBody,
				thoiHanDong: thoiHanDongBody,
			},
		}, { status: 201 });

	} catch (error) {
		console.error('Lỗi khi tạo hạn đóng học phí:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi tạo hạn đóng học phí', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

/**
 * Xóa hạn đóng học phí.
 * 
 * DELETE /api/quan-ly-han-dong-hoc-phi?maThoiHan=TH001
 */
export async function DELETE(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/quan-ly-han-dong-hoc-phi';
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
	const maThoiHanParam = searchParams.get('maThoiHan')?.trim();

	if (!maThoiHanParam) {
		return NextResponse.json(
			{ message: 'Thiếu mã thời hạn', code: 'MISSING_MA_THOI_HAN' },
			{ status: 400 }
		);
	}

	const db = getDb();

	try {
		// 3. Kiểm tra hạn đóng học phí tồn tại
		const existingDeadline = await db.query.hanDongHocPhi.findFirst({
			where: eq(hanDongHocPhi.maThoiHan, maThoiHanParam),
		});

		if (!existingDeadline) {
			return NextResponse.json(
				{ message: `Không tìm thấy hạn đóng học phí với mã '${maThoiHanParam}'`, code: 'DEADLINE_NOT_FOUND' },
				{ status: 404 }
			);
		}

		// 4. Xóa hạn đóng học phí
		await db.transaction(async (tx) => {
			await tx.delete(hanDongHocPhi)
				.where(eq(hanDongHocPhi.maThoiHan, maThoiHanParam));
		});

		return NextResponse.json({
			message: 'Xóa hạn đóng học phí thành công',
			data: {
				maThoiHan: maThoiHanParam,
			},
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi xóa hạn đóng học phí:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi xóa hạn đóng học phí', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

/**
 * Cập nhật hạn đóng học phí.
 * 
 * PUT /api/quan-ly-han-dong-hoc-phi?maThoiHan=TH001
 * Body: { maHocKy?, namHoc?, thoiHanDong? }
 */
export async function PUT(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/quan-ly-han-dong-hoc-phi';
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
	const maThoiHanParam = searchParams.get('maThoiHan')?.trim();

	if (!maThoiHanParam) {
		return NextResponse.json(
			{ message: 'Thiếu mã thời hạn', code: 'MISSING_MA_THOI_HAN' },
			{ status: 400 }
		);
	}

	// 3. Đọc và validate body
	let body: {
		maHocKy?: string;
		namHoc?: number;
		thoiHanDong?: string;
	};

	try {
		body = await request.json();
	} catch {
		return NextResponse.json({ message: 'Body JSON không hợp lệ', code: 'INVALID_INPUT' }, { status: 400 });
	}

	const { maHocKy: maHocKyBody, namHoc: namHocBody, thoiHanDong: thoiHanDongBody } = body;

	const db = getDb();

	try {
		// 4. Tìm hạn đóng học phí hiện tại
		const existingDeadline = await db.query.hanDongHocPhi.findFirst({
			where: eq(hanDongHocPhi.maThoiHan, maThoiHanParam),
		});

		if (!existingDeadline) {
			return NextResponse.json(
				{ message: `Không tìm thấy hạn đóng học phí với mã '${maThoiHanParam}'`, code: 'DEADLINE_NOT_FOUND' },
				{ status: 404 }
			);
		}

		// 5. Validate và chuẩn bị các trường cập nhật
		const updates: { maHocKy?: string; namHoc?: number; thoiHanDong?: string } = {};

		if (maHocKyBody !== undefined) {
			if (typeof maHocKyBody !== 'string' || maHocKyBody.trim() === '') {
				return NextResponse.json(
					{ message: 'Mã học kỳ không hợp lệ', code: 'INVALID_MA_HOC_KY' },
					{ status: 400 }
				);
			}

			// Kiểm tra học kỳ tồn tại
			const existingHocKy = await db.query.hocKyTrongNam.findFirst({
				where: eq(hocKyTrongNam.maHocKy, maHocKyBody.trim()),
			});

			if (!existingHocKy) {
				return NextResponse.json(
					{ message: `Không tìm thấy học kỳ với mã '${maHocKyBody}'`, code: 'HOC_KY_NOT_FOUND' },
					{ status: 404 }
				);
			}

			updates.maHocKy = maHocKyBody.trim();
		}

		if (namHocBody !== undefined) {
			if (typeof namHocBody !== 'number' || namHocBody <= 0) {
				return NextResponse.json(
					{ message: 'Năm học không hợp lệ', code: 'INVALID_NAM_HOC' },
					{ status: 400 }
				);
			}
			updates.namHoc = namHocBody;
		}

		if (thoiHanDongBody !== undefined) {
			if (typeof thoiHanDongBody !== 'string' || thoiHanDongBody.trim() === '') {
				return NextResponse.json(
					{ message: 'Ngày hạn đóng học phí không hợp lệ', code: 'INVALID_DATE' },
					{ status: 400 }
				);
			}

			const thoiHanDongDate = new Date(thoiHanDongBody);
			if (isNaN(thoiHanDongDate.getTime())) {
				return NextResponse.json(
					{ message: 'Ngày hạn đóng học phí không hợp lệ', code: 'INVALID_DATE' },
					{ status: 400 }
				);
			}

			// Validate: date cannot be before current date
			const now = new Date();
			const thoiHanDongDateOnly = new Date(thoiHanDongDate.getFullYear(), thoiHanDongDate.getMonth(), thoiHanDongDate.getDate());
			const todayDateOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());

			if (thoiHanDongDateOnly < todayDateOnly) {
				return NextResponse.json(
					{ message: 'Ngày hạn đóng học phí không được trước ngày hiện tại', code: 'INVALID_DATE_PAST' },
					{ status: 400 }
				);
			}

			// Validate: year must be current year <= year <= current year + 1
			const currentYear = now.getFullYear();
			const thoiHanDongYear = thoiHanDongDate.getFullYear();

			if (thoiHanDongYear < currentYear || thoiHanDongYear > currentYear + 1) {
				return NextResponse.json(
					{ message: `Năm của ngày hạn đóng học phí phải trong khoảng ${currentYear} đến ${currentYear + 1}`, code: 'INVALID_YEAR_RANGE' },
					{ status: 400 }
				);
			}

			updates.thoiHanDong = thoiHanDongBody;
		}

		if (Object.keys(updates).length === 0) {
			return NextResponse.json(
				{ message: 'Không có trường nào để cập nhật', code: 'NO_UPDATES' },
				{ status: 400 }
			);
		}

		// 6. Cập nhật hạn đóng học phí
		await db.transaction(async (tx) => {
			await tx.update(hanDongHocPhi)
				.set(updates)
				.where(eq(hanDongHocPhi.maThoiHan, maThoiHanParam));
		});

		return NextResponse.json({
			message: 'Cập nhật hạn đóng học phí thành công',
			data: { maThoiHan: maThoiHanParam },
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi cập nhật hạn đóng học phí:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi cập nhật hạn đóng học phí', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

/**
 * Cập nhật một phần hạn đóng học phí (alias cho PUT).
 * 
 * PATCH /api/quan-ly-han-dong-hoc-phi?maThoiHan=TH001
 * Body: { maHocKy?, namHoc?, thoiHanDong? }
 */
export async function PATCH(request: NextRequest) {
	// PATCH có logic giống PUT, gọi lại PUT
	return PUT(request);
}

