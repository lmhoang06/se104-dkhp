import { NextResponse, type NextRequest } from 'next/server';
import { getRouteAccessController } from '@/app/auth/container';
import { getDb } from '@/app/db/drizzle';
import { monHoc, loaiMonHoc, monHocMo, ctPhieuDangKyHocPhan } from '@/db/schema';
import { eq } from 'drizzle-orm';

export const runtime = 'nodejs';

/**
 * Cập nhật thông tin môn học.
 * 
 * PUT /api/mon-hoc/[maMonHoc]
 * Body: { tenMonHoc?, soTiet?, maLoaiMonHoc? }
 */
export async function PUT(
	request: NextRequest,
	{ params }: { params: Promise<{ maMonHoc: string }> }
) {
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

	// 2. Lấy mã môn học từ params
	const { maMonHoc: maMonHocParam } = await params;

	if (!maMonHocParam || maMonHocParam.trim() === '') {
		return NextResponse.json(
			{ message: 'Thiếu mã môn học', code: 'MISSING_MA_MON_HOC' },
			{ status: 400 }
		);
	}

	// 3. Đọc và validate body
	let body: {
		tenMonHoc?: string;
		soTiet?: number;
		maLoaiMonHoc?: string;
	};

	try {
		body = await request.json();
	} catch {
		return NextResponse.json({ message: 'Body JSON không hợp lệ', code: 'INVALID_INPUT' }, { status: 400 });
	}

	const { tenMonHoc: tenMonHocBody, soTiet: soTietBody, maLoaiMonHoc: maLoaiMonHocBody } = body;

	// Validate soTiet if provided
	if (soTietBody !== undefined && (typeof soTietBody !== 'number' || soTietBody <= 0)) {
		return NextResponse.json(
			{ message: 'Số tiết không hợp lệ (phải là số dương)', code: 'INVALID_SO_TIET' },
			{ status: 400 }
		);
	}

	const db = getDb();

	try {
		// 4. Tìm môn học hiện tại
		const existingCourse = await db.query.monHoc.findFirst({
			where: eq(monHoc.maMonHoc, maMonHocParam),
		});

		if (!existingCourse) {
			return NextResponse.json(
				{ message: `Không tìm thấy môn học với mã '${maMonHocParam}'`, code: 'COURSE_NOT_FOUND' },
				{ status: 404 }
			);
		}

		// 5. Validate foreign keys if provided
		if (maLoaiMonHocBody) {
			const validLoaiMonHoc = await db.query.loaiMonHoc.findFirst({
				where: eq(loaiMonHoc.maLoaiMonHoc, maLoaiMonHocBody),
			});
			if (!validLoaiMonHoc) {
				return NextResponse.json(
					{ message: `Mã loại môn học '${maLoaiMonHocBody}' không tồn tại`, code: 'INVALID_LOAI_MON_HOC' },
					{ status: 400 }
				);
			}
		}

		// 6. Cập nhật môn học
		const updates: { tenMonHoc?: string; soTiet?: number; maLoaiMonHoc?: string } = {};
		if (tenMonHocBody !== undefined && tenMonHocBody.trim() !== '') {
			updates.tenMonHoc = tenMonHocBody.trim();
		}
		if (soTietBody !== undefined) {
			updates.soTiet = soTietBody;
		}
		if (maLoaiMonHocBody !== undefined && maLoaiMonHocBody.trim() !== '') {
			updates.maLoaiMonHoc = maLoaiMonHocBody.trim();
		}

		if (Object.keys(updates).length === 0) {
			return NextResponse.json(
				{ message: 'Không có trường nào để cập nhật', code: 'NO_UPDATES' },
				{ status: 400 }
			);
		}

		await db.transaction(async (tx) => {
			await tx.update(monHoc)
				.set(updates)
				.where(eq(monHoc.maMonHoc, maMonHocParam));
		});

		return NextResponse.json({
			message: 'Cập nhật môn học thành công',
			data: { maMonHoc: maMonHocParam },
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi cập nhật môn học:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi cập nhật môn học', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

/**
 * Cập nhật một phần thông tin môn học (alias cho PUT).
 * 
 * PATCH /api/mon-hoc/[maMonHoc]
 * Body: { tenMonHoc?, soTiet?, maLoaiMonHoc? }
 */
export async function PATCH(
	request: NextRequest,
	{ params }: { params: Promise<{ maMonHoc: string }> }
) {
	// PATCH có logic giống PUT, gọi lại PUT
	return PUT(request, { params });
}

/**
 * Xóa môn học.
 * 
 * DELETE /api/mon-hoc/[maMonHoc]
 */
export async function DELETE(
	request: NextRequest,
	{ params }: { params: Promise<{ maMonHoc: string }> }
) {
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

	// 2. Lấy mã môn học từ params
	const { maMonHoc: maMonHocParam } = await params;

	if (!maMonHocParam || maMonHocParam.trim() === '') {
		return NextResponse.json(
			{ message: 'Thiếu mã môn học', code: 'MISSING_MA_MON_HOC' },
			{ status: 400 }
		);
	}

	const db = getDb();

	try {
		// 3. Tìm môn học hiện tại
		const existingCourse = await db.query.monHoc.findFirst({
			where: eq(monHoc.maMonHoc, maMonHocParam),
		});

		if (!existingCourse) {
			return NextResponse.json(
				{ message: `Không tìm thấy môn học với mã '${maMonHocParam}'`, code: 'COURSE_NOT_FOUND' },
				{ status: 404 }
			);
		}

		// 4. Kiểm tra xem môn học có đang mở và có sinh viên đăng ký không
		const openedCourse = await db.query.monHocMo.findFirst({
			where: eq(monHocMo.maMonHoc, maMonHocParam)
		});

		if (openedCourse) {
			// Kiểm tra xem có đăng ký nào cho môn học này không
			const existingRegistration = await db.query.ctPhieuDangKyHocPhan.findFirst({
				where: eq(ctPhieuDangKyHocPhan.maMonHoc, maMonHocParam)
			});

			if (existingRegistration) {
				return NextResponse.json({
					message: 'Không thể xóa môn học vì môn học đã mở và có sinh viên đăng ký',
					code: 'COURSE_OPENED_WITH_REGISTRATIONS'
				}, { status: 400 });
			}
		}

		// 5. Xóa môn học
		await db.transaction(async (tx) => {
			await tx.delete(monHoc)
				.where(eq(monHoc.maMonHoc, maMonHocParam));
		});

		return NextResponse.json({
			message: 'Xóa môn học thành công',
			data: { maMonHoc: maMonHocParam },
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi xóa môn học:', error);

		// Kiểm tra lỗi foreign key constraint
		const errorMessage = error instanceof Error ? error.message : '';
		if (errorMessage.includes('foreign key') || errorMessage.includes('violates')) {
			return NextResponse.json(
				{ message: 'Không thể xóa môn học vì đang được sử dụng trong hệ thống', code: 'FOREIGN_KEY_CONSTRAINT' },
				{ status: 400 }
			);
		}

		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi xóa môn học', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

