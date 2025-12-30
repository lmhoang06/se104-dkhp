import { NextResponse, type NextRequest } from 'next/server';
import { getRouteAccessController } from '@/app/auth/container';
import { getDb } from '@/app/db/drizzle';
import { loaiMonHoc, monHoc } from '@/db/schema';
import { eq } from 'drizzle-orm';

export const runtime = 'nodejs';

/**
 * Cập nhật thông tin loại môn học.
 * 
 * PUT /api/loai-mon-hoc/[maLoaiMonHoc]
 * Body: { tenLoaiMonHoc?, soTietMotTinChi?, giaMotTinChi? }
 */
export async function PUT(
	request: NextRequest,
	{ params }: { params: Promise<{ maLoaiMonHoc: string }> }
) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/loai-mon-hoc';
	const accessToken = request.cookies.get('access_token')?.value;
	const routeAccessController = getRouteAccessController();

	const accessResult = await routeAccessController.checkAccess(pathname, accessToken);
	if (!accessResult.allowed) {
		if (accessResult.reason === 'UNAUTHENTICATED') {
			return NextResponse.json({ message: 'Chưa đăng nhập', code: 'UNAUTHENTICATED' }, { status: 401 });
		}
		return NextResponse.json({ message: 'Không có quyền thực hiện thao tác này', code: 'INSUFFICIENT_PERMISSIONS' }, { status: 403 });
	}

	// 2. Lấy mã loại môn học từ params
	const { maLoaiMonHoc: maLoaiMonHocParam } = await params;

	if (!maLoaiMonHocParam || maLoaiMonHocParam.trim() === '') {
		return NextResponse.json(
			{ message: 'Thiếu mã loại môn học', code: 'MISSING_MA_LOAI_MON_HOC' },
			{ status: 400 }
		);
	}

	// 3. Đọc và validate body
	let body: {
		tenLoaiMonHoc?: string;
		soTietMotTinChi?: number;
		giaMotTinChi?: string;
	};

	try {
		body = await request.json();
	} catch {
		return NextResponse.json({ message: 'Body JSON không hợp lệ', code: 'INVALID_INPUT' }, { status: 400 });
	}

	const { tenLoaiMonHoc: tenLoaiMonHocBody, soTietMotTinChi: soTietMotTinChiBody, giaMotTinChi: giaMotTinChiBody } = body;

	// Validate soTietMotTinChi if provided
	if (soTietMotTinChiBody !== undefined && (typeof soTietMotTinChiBody !== 'number' || soTietMotTinChiBody <= 0)) {
		return NextResponse.json(
			{ message: 'Số tiết một tín chỉ không hợp lệ (phải là số dương)', code: 'INVALID_SO_TIET_MOT_TIN_CHI' },
			{ status: 400 }
		);
	}

	// Validate giaMotTinChi if provided
	if (giaMotTinChiBody !== undefined) {
		const giaMotTinChiNum = parseFloat(giaMotTinChiBody);
		if (isNaN(giaMotTinChiNum) || giaMotTinChiNum < 0) {
			return NextResponse.json(
				{ message: 'Giá một tín chỉ không hợp lệ (phải là số dương)', code: 'INVALID_GIA_MOT_TIN_CHI' },
				{ status: 400 }
			);
		}
	}

	const db = getDb();

	try {
		// 4. Tìm loại môn học hiện tại
		const existingLoaiMonHoc = await db.query.loaiMonHoc.findFirst({
			where: eq(loaiMonHoc.maLoaiMonHoc, maLoaiMonHocParam),
		});

		if (!existingLoaiMonHoc) {
			return NextResponse.json(
				{ message: `Không tìm thấy loại môn học với mã '${maLoaiMonHocParam}'`, code: 'LOAI_MON_HOC_NOT_FOUND' },
				{ status: 404 }
			);
		}

		// 5. Cập nhật loại môn học
		const updates: { tenLoaiMonHoc?: string; soTietMotTinChi?: number; giaMotTinChi?: string } = {};
		if (tenLoaiMonHocBody !== undefined && tenLoaiMonHocBody.trim() !== '') {
			updates.tenLoaiMonHoc = tenLoaiMonHocBody.trim();
		}
		if (soTietMotTinChiBody !== undefined) {
			updates.soTietMotTinChi = soTietMotTinChiBody;
		}
		if (giaMotTinChiBody !== undefined && giaMotTinChiBody.trim() !== '') {
			updates.giaMotTinChi = giaMotTinChiBody.trim();
		}

		if (Object.keys(updates).length === 0) {
			return NextResponse.json(
				{ message: 'Không có trường nào để cập nhật', code: 'NO_UPDATES' },
				{ status: 400 }
			);
		}

		await db.transaction(async (tx) => {
			await tx.update(loaiMonHoc)
				.set(updates)
				.where(eq(loaiMonHoc.maLoaiMonHoc, maLoaiMonHocParam));
		});

		return NextResponse.json({
			message: 'Cập nhật loại môn học thành công',
			data: { maLoaiMonHoc: maLoaiMonHocParam },
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi cập nhật loại môn học:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi cập nhật loại môn học', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

/**
 * Cập nhật một phần thông tin loại môn học (alias cho PUT).
 * 
 * PATCH /api/loai-mon-hoc/[maLoaiMonHoc]
 * Body: { tenLoaiMonHoc?, soTietMotTinChi?, giaMotTinChi? }
 */
export async function PATCH(
	request: NextRequest,
	{ params }: { params: Promise<{ maLoaiMonHoc: string }> }
) {
	// PATCH có logic giống PUT, gọi lại PUT
	return PUT(request, { params });
}

/**
 * Xóa loại môn học.
 * 
 * DELETE /api/loai-mon-hoc/[maLoaiMonHoc]
 */
export async function DELETE(
	request: NextRequest,
	{ params }: { params: Promise<{ maLoaiMonHoc: string }> }
) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/loai-mon-hoc';
	const accessToken = request.cookies.get('access_token')?.value;
	const routeAccessController = getRouteAccessController();

	const accessResult = await routeAccessController.checkAccess(pathname, accessToken);
	if (!accessResult.allowed) {
		if (accessResult.reason === 'UNAUTHENTICATED') {
			return NextResponse.json({ message: 'Chưa đăng nhập', code: 'UNAUTHENTICATED' }, { status: 401 });
		}
		return NextResponse.json({ message: 'Không có quyền thực hiện thao tác này', code: 'INSUFFICIENT_PERMISSIONS' }, { status: 403 });
	}

	// 2. Lấy mã loại môn học từ params
	const { maLoaiMonHoc: maLoaiMonHocParam } = await params;

	if (!maLoaiMonHocParam || maLoaiMonHocParam.trim() === '') {
		return NextResponse.json(
			{ message: 'Thiếu mã loại môn học', code: 'MISSING_MA_LOAI_MON_HOC' },
			{ status: 400 }
		);
	}

	const db = getDb();

	try {
		// 3. Tìm loại môn học hiện tại
		const existingLoaiMonHoc = await db.query.loaiMonHoc.findFirst({
			where: eq(loaiMonHoc.maLoaiMonHoc, maLoaiMonHocParam),
		});

		if (!existingLoaiMonHoc) {
			return NextResponse.json(
				{ message: `Không tìm thấy loại môn học với mã '${maLoaiMonHocParam}'`, code: 'LOAI_MON_HOC_NOT_FOUND' },
				{ status: 404 }
			);
		}

		// 4. Kiểm tra xem có môn học nào đang sử dụng loại môn học này không
		const relatedMonHoc = await db.query.monHoc.findFirst({
			where: eq(monHoc.maLoaiMonHoc, maLoaiMonHocParam),
		});

		if (relatedMonHoc) {
			return NextResponse.json(
				{ message: 'Không thể xóa loại môn học vì đang có môn học sử dụng loại này', code: 'HAS_RELATED_MON_HOC' },
				{ status: 400 }
			);
		}

		// 5. Xóa loại môn học
		await db.transaction(async (tx) => {
			await tx.delete(loaiMonHoc)
				.where(eq(loaiMonHoc.maLoaiMonHoc, maLoaiMonHocParam));
		});

		return NextResponse.json({
			message: 'Xóa loại môn học thành công',
			data: { maLoaiMonHoc: maLoaiMonHocParam },
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi xóa loại môn học:', error);

		// Kiểm tra lỗi foreign key constraint
		const errorMessage = error instanceof Error ? error.message : '';
		if (errorMessage.includes('foreign key') || errorMessage.includes('violates')) {
			return NextResponse.json(
				{ message: 'Không thể xóa loại môn học vì đang được sử dụng trong hệ thống', code: 'FOREIGN_KEY_CONSTRAINT' },
				{ status: 400 }
			);
		}

		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi xóa loại môn học', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

