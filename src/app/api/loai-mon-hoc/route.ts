import { NextResponse, type NextRequest } from 'next/server';
import { getRouteAccessController } from '@/app/auth/container';
import { getDb } from '@/app/db/drizzle';
import { loaiMonHoc } from '@/db/schema';
import { eq, asc } from 'drizzle-orm';

export const runtime = 'nodejs';

/**
 * Lấy danh sách loại môn học.
 * 
 * GET /api/loai-mon-hoc
 */
export async function GET(request: NextRequest) {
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

	const db = getDb();

	try {
		// 2. Truy vấn danh sách loại môn học
		const loaiMonHocList = await db.query.loaiMonHoc.findMany({
			orderBy: asc(loaiMonHoc.tenLoaiMonHoc),
		});

		// 3. Format dữ liệu trả về
		const result = loaiMonHocList.map((l) => ({
			maLoaiMonHoc: l.maLoaiMonHoc,
			tenLoaiMonHoc: l.tenLoaiMonHoc,
			soTietMotTinChi: l.soTietMotTinChi,
			giaMotTinChi: l.giaMotTinChi,
		}));

		return NextResponse.json({
			message: 'Lấy danh sách loại môn học thành công',
			data: result,
			total: result.length,
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi lấy danh sách loại môn học:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi lấy danh sách loại môn học', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

/**
 * Tạo loại môn học mới.
 * 
 * POST /api/loai-mon-hoc
 * Body: { maLoaiMonHoc, tenLoaiMonHoc, soTietMotTinChi, giaMotTinChi }
 */
export async function POST(request: NextRequest) {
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

	// 2. Đọc và validate body
	let body: {
		maLoaiMonHoc?: string;
		tenLoaiMonHoc?: string;
		soTietMotTinChi?: number;
		giaMotTinChi?: string;
	};

	try {
		body = await request.json();
	} catch {
		return NextResponse.json({ message: 'Body JSON không hợp lệ', code: 'INVALID_INPUT' }, { status: 400 });
	}

	const { maLoaiMonHoc: maLoaiMonHocBody, tenLoaiMonHoc: tenLoaiMonHocBody, soTietMotTinChi: soTietMotTinChiBody, giaMotTinChi: giaMotTinChiBody } = body;

	// Validate required fields
	const missingFields: string[] = [];
	if (typeof maLoaiMonHocBody !== 'string' || maLoaiMonHocBody.trim() === '') missingFields.push('maLoaiMonHoc');
	if (typeof tenLoaiMonHocBody !== 'string' || tenLoaiMonHocBody.trim() === '') missingFields.push('tenLoaiMonHoc');
	if (typeof soTietMotTinChiBody !== 'number' || soTietMotTinChiBody <= 0) missingFields.push('soTietMotTinChi');
	if (typeof giaMotTinChiBody !== 'string' || giaMotTinChiBody.trim() === '') missingFields.push('giaMotTinChi');

	if (missingFields.length > 0) {
		return NextResponse.json(
			{ message: `Thiếu hoặc không hợp lệ các trường: ${missingFields.join(', ')}`, code: 'INVALID_INPUT' },
			{ status: 400 }
		);
	}

	const db = getDb();

	try {
		// 3. Kiểm tra mã loại môn học đã tồn tại chưa
		const existingLoaiMonHoc = await db.query.loaiMonHoc.findFirst({
			where: eq(loaiMonHoc.maLoaiMonHoc, maLoaiMonHocBody!),
		});

		if (existingLoaiMonHoc) {
			return NextResponse.json(
				{ message: `Mã loại môn học '${maLoaiMonHocBody}' đã tồn tại`, code: 'DUPLICATE_MA_LOAI_MON_HOC' },
				{ status: 400 }
			);
		}

		// 4. Validate giaMotTinChi là số hợp lệ
		const giaMotTinChiNum = parseFloat(giaMotTinChiBody!);
		if (isNaN(giaMotTinChiNum) || giaMotTinChiNum < 0) {
			return NextResponse.json(
				{ message: 'Giá một tín chỉ phải là số dương', code: 'INVALID_GIA_MOT_TIN_CHI' },
				{ status: 400 }
			);
		}

		// 5. Thêm loại môn học mới
		await db.transaction(async (tx) => {
			await tx.insert(loaiMonHoc).values({
				maLoaiMonHoc: maLoaiMonHocBody!,
				tenLoaiMonHoc: tenLoaiMonHocBody!,
				soTietMotTinChi: soTietMotTinChiBody!,
				giaMotTinChi: giaMotTinChiBody!,
			});
		});

		return NextResponse.json({
			message: 'Tạo loại môn học thành công',
			data: {
				maLoaiMonHoc: maLoaiMonHocBody,
				tenLoaiMonHoc: tenLoaiMonHocBody,
				soTietMotTinChi: soTietMotTinChiBody,
				giaMotTinChi: giaMotTinChiBody,
			},
		}, { status: 201 });

	} catch (error) {
		console.error('Lỗi khi tạo loại môn học:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi tạo loại môn học', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

