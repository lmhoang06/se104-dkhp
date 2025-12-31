import { NextResponse, type NextRequest } from 'next/server';
import { getRouteAccessController } from '@/app/auth/container';
import { getDb } from '@/app/db/drizzle';
import { hocKyTrongNam } from '@/db/schema';
import { eq } from 'drizzle-orm';

export const runtime = 'nodejs';

/**
 * Cập nhật hạn đóng học phí cho học kỳ.
 * 
 * PUT /api/quan-ly-han-dong-hoc-phi?maHocKy=HK1
 * Body: { thoiHanDong: string }
 * 
 * Note: hanDongHocPhi is now a column in HOCKYTRONGNAM table, not a separate table.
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
	const maHocKyParam = searchParams.get('maHocKy')?.trim();

	if (!maHocKyParam) {
		return NextResponse.json(
			{ message: 'Thiếu mã học kỳ', code: 'MISSING_MA_HOC_KY' },
			{ status: 400 }
		);
	}

	// 3. Đọc và validate body
	let body: {
		thoiHanDong?: string;
	};

	try {
		body = await request.json();
	} catch {
		return NextResponse.json({ message: 'Body JSON không hợp lệ', code: 'INVALID_INPUT' }, { status: 400 });
	}

	const { thoiHanDong: thoiHanDongBody } = body;

	if (thoiHanDongBody === undefined) {
		return NextResponse.json(
			{ message: 'Thiếu trường thoiHanDong', code: 'INVALID_INPUT' },
			{ status: 400 }
		);
	}

	if (typeof thoiHanDongBody !== 'string' || thoiHanDongBody.trim() === '') {
		return NextResponse.json(
			{ message: 'Ngày hạn đóng học phí không hợp lệ', code: 'INVALID_DATE' },
			{ status: 400 }
		);
	}

	// 4. Validate thoiHanDong date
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

	const db = getDb();

	try {
		// 5. Kiểm tra học kỳ tồn tại
		const existingHocKy = await db.query.hocKyTrongNam.findFirst({
			where: eq(hocKyTrongNam.maHocKy, maHocKyParam),
		});

		if (!existingHocKy) {
			return NextResponse.json(
				{ message: `Không tìm thấy học kỳ với mã '${maHocKyParam}'`, code: 'HOC_KY_NOT_FOUND' },
				{ status: 404 }
			);
		}

		// 6. Cập nhật hạn đóng học phí trong HOCKYTRONGNAM
		await db.transaction(async (tx) => {
			await tx.update(hocKyTrongNam)
				.set({ hanDongHocPhi: thoiHanDongBody })
				.where(eq(hocKyTrongNam.maHocKy, maHocKyParam));
		});

		return NextResponse.json({
			message: 'Cập nhật hạn đóng học phí thành công',
			data: {
				maHocKy: maHocKyParam,
				thoiHanDong: thoiHanDongBody,
			},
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
 * PATCH /api/quan-ly-han-dong-hoc-phi?maHocKy=HK1
 * Body: { thoiHanDong? }
 */
export async function PATCH(request: NextRequest) {
	// PATCH có logic giống PUT, gọi lại PUT
	return PUT(request);
}
