import { NextResponse, type NextRequest } from 'next/server';
import { getRouteAccessController } from '@/app/auth/container';
import { getDb } from '@/app/db/drizzle';
import { chuongTrinhHoc, monHoc, nganh } from '@/db/schema';
import { eq, and } from 'drizzle-orm';

export const runtime = 'nodejs';

/**
 * Lấy chương trình học cho một ngành.
 * 
 * GET /api/chuong-trinh-hoc?maNganh=NG001
 */
export async function GET(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/chuong-trinh-hoc';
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

		// 4. Truy vấn chương trình học với relations
		const curriculumItems = await db.query.chuongTrinhHoc.findMany({
			where: eq(chuongTrinhHoc.maNganh, maNganhParam),
			with: {
				monHoc: {
					with: {
						loaiMonHoc: true,
					},
				},
			},
		});

		// 5. Nhóm theo HocKy
		const groupedByHocKy: Record<number, typeof curriculumItems> = {};
		for (const item of curriculumItems) {
			const hocKy = item.hocKy;
			if (!groupedByHocKy[hocKy]) {
				groupedByHocKy[hocKy] = [];
			}
			groupedByHocKy[hocKy].push(item);
		}

		// 6. Format dữ liệu trả về
		const result = Object.keys(groupedByHocKy)
			.map((hocKyStr) => parseInt(hocKyStr, 10))
			.sort((a, b) => a - b)
			.map((hocKy) => ({
				hocKy,
				monHoc: groupedByHocKy[hocKy].map((item) => ({
					maNganh: item.maNganh,
					maMonHoc: item.maMonHoc,
					hocKy: item.hocKy,
					monHoc: item.monHoc ? {
						maMonHoc: item.monHoc.maMonHoc,
						tenMonHoc: item.monHoc.tenMonHoc,
						soTiet: item.monHoc.soTiet,
						loaiMonHoc: item.monHoc.loaiMonHoc ? {
							maLoaiMonHoc: item.monHoc.loaiMonHoc.maLoaiMonHoc,
							tenLoaiMonHoc: item.monHoc.loaiMonHoc.tenLoaiMonHoc,
						} : null,
					} : null,
				})),
			}));

		return NextResponse.json({
			message: 'Lấy chương trình học thành công',
			data: result,
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi lấy chương trình học:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi lấy chương trình học', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

/**
 * Thêm môn học vào chương trình học.
 * 
 * POST /api/chuong-trinh-hoc
 * Body: { maNganh, maMonHoc, hocKy }
 */
export async function POST(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/chuong-trinh-hoc';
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
		maMonHoc?: string;
		hocKy?: number;
	};

	try {
		body = await request.json();
	} catch {
		return NextResponse.json({ message: 'Body JSON không hợp lệ', code: 'INVALID_INPUT' }, { status: 400 });
	}

	const { maNganh: maNganhBody, maMonHoc: maMonHocBody, hocKy: hocKyBody } = body;

	// Validate required fields
	const missingFields: string[] = [];
	if (typeof maNganhBody !== 'string' || maNganhBody.trim() === '') missingFields.push('maNganh');
	if (typeof maMonHocBody !== 'string' || maMonHocBody.trim() === '') missingFields.push('maMonHoc');
	if (typeof hocKyBody !== 'number' || hocKyBody <= 0) missingFields.push('hocKy');

	if (missingFields.length > 0) {
		return NextResponse.json(
			{ message: `Thiếu hoặc không hợp lệ các trường: ${missingFields.join(', ')}`, code: 'INVALID_INPUT' },
			{ status: 400 }
		);
	}

	const db = getDb();

	try {
		// 3. Kiểm tra ngành tồn tại
		const existingNganh = await db.query.nganh.findFirst({
			where: eq(nganh.maNganh, maNganhBody!),
		});

		if (!existingNganh) {
			return NextResponse.json(
				{ message: `Không tìm thấy ngành với mã '${maNganhBody}'`, code: 'NGANH_NOT_FOUND' },
				{ status: 404 }
			);
		}

		// 4. Kiểm tra môn học tồn tại
		const existingMonHoc = await db.query.monHoc.findFirst({
			where: eq(monHoc.maMonHoc, maMonHocBody!),
		});

		if (!existingMonHoc) {
			return NextResponse.json(
				{ message: `Không tìm thấy môn học với mã '${maMonHocBody}'`, code: 'MON_HOC_NOT_FOUND' },
				{ status: 404 }
			);
		}

		// 5. Kiểm tra môn học đã có trong chương trình học chưa
		const existingCurriculum = await db.query.chuongTrinhHoc.findFirst({
			where: and(
				eq(chuongTrinhHoc.maNganh, maNganhBody!),
				eq(chuongTrinhHoc.maMonHoc, maMonHocBody!)
			),
		});

		if (existingCurriculum) {
			return NextResponse.json(
				{ message: `Môn học '${maMonHocBody}' đã có trong chương trình học của ngành này`, code: 'DUPLICATE_COURSE' },
				{ status: 400 }
			);
		}

		// 6. Thêm môn học vào chương trình học
		await db.transaction(async (tx) => {
			await tx.insert(chuongTrinhHoc).values({
				maNganh: maNganhBody!,
				maMonHoc: maMonHocBody!,
				hocKy: hocKyBody!,
			});
		});

		return NextResponse.json({
			message: 'Thêm môn học vào chương trình học thành công',
			data: {
				maNganh: maNganhBody,
				maMonHoc: maMonHocBody,
				hocKy: hocKyBody,
			},
		}, { status: 201 });

	} catch (error) {
		console.error('Lỗi khi thêm môn học vào chương trình học:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi thêm môn học vào chương trình học', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

/**
 * Xóa môn học khỏi chương trình học.
 * 
 * DELETE /api/chuong-trinh-hoc?maNganh=NG001&maMonHoc=MH001
 */
export async function DELETE(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/chuong-trinh-hoc';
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
	const maMonHocParam = searchParams.get('maMonHoc')?.trim();

	if (!maNganhParam || !maMonHocParam) {
		return NextResponse.json(
			{ message: 'Thiếu mã ngành hoặc mã môn học', code: 'MISSING_PARAMS' },
			{ status: 400 }
		);
	}

	const db = getDb();

	try {
		// 3. Kiểm tra môn học có trong chương trình học không
		const existingCurriculum = await db.query.chuongTrinhHoc.findFirst({
			where: and(
				eq(chuongTrinhHoc.maNganh, maNganhParam),
				eq(chuongTrinhHoc.maMonHoc, maMonHocParam)
			),
		});

		if (!existingCurriculum) {
			return NextResponse.json(
				{ message: `Không tìm thấy môn học '${maMonHocParam}' trong chương trình học của ngành này`, code: 'CURRICULUM_ITEM_NOT_FOUND' },
				{ status: 404 }
			);
		}

		// 4. Xóa môn học khỏi chương trình học
		await db.transaction(async (tx) => {
			await tx.delete(chuongTrinhHoc)
				.where(and(
					eq(chuongTrinhHoc.maNganh, maNganhParam),
					eq(chuongTrinhHoc.maMonHoc, maMonHocParam)
				));
		});

		return NextResponse.json({
			message: 'Xóa môn học khỏi chương trình học thành công',
			data: {
				maNganh: maNganhParam,
				maMonHoc: maMonHocParam,
			},
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi xóa môn học khỏi chương trình học:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi xóa môn học khỏi chương trình học', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

