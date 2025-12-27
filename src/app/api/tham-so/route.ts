import { NextResponse, type NextRequest } from 'next/server';
import { getRouteAccessController } from '@/app/auth/container';
import { getDb } from '@/app/db/drizzle';

export const runtime = 'nodejs';

/**
 * Lấy các tham số hệ thống từ bảng THAMSO.
 * 
 * GET /api/tham-so?thamso=maHocKyHienTai,namHocHienTai
 * Query params:
 *   - thamso: danh sách tên tham số cách nhau bởi dấu phẩy (maHocKyHienTai, namHocHienTai, ngayBatDauDKHP, ngayKetThucDKHP)
 * 
 * Nếu không có query params, trả về object rỗng.
 * Các tham số không hợp lệ sẽ bị bỏ qua.
 */
export async function GET(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/tham-so';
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
	const thamsoParam = searchParams.get('thamso')?.trim();

	// Nếu không có query params, trả về object rỗng
	if (!thamsoParam) {
		return NextResponse.json({}, { status: 200 });
	}

	// 3. Parse và filter các tham số hợp lệ
	const requestedFields = thamsoParam
		.split(',')
		.map(field => field.trim())
		.filter(field => field.length > 0);

	// Danh sách các field hợp lệ từ schema
	const validFields = new Set(['maHocKyHienTai', 'namHocHienTai', 'ngayBatDauDKHP', 'ngayKetThucDKHP']);
	const validRequestedFields = requestedFields.filter(field => validFields.has(field));

	// Nếu không có field hợp lệ nào, trả về object rỗng
	if (validRequestedFields.length === 0) {
		return NextResponse.json({}, { status: 200 });
	}

	const db = getDb();

	try {
		// 4. Query THAMSO table (single row table)
		const thamSoRecord = await db.query.thamSo.findFirst();

		if (!thamSoRecord) {
			return NextResponse.json(
				{ message: 'Không tìm thấy tham số hệ thống', code: 'THAMSO_NOT_FOUND' },
				{ status: 404 }
			);
		}

		// 5. Map database field names to response format
		const result: Record<string, unknown> = {};

		if (validRequestedFields.includes('maHocKyHienTai')) {
			result.MaHocKyHienTai = thamSoRecord.maHocKyHienTai;
		}
		if (validRequestedFields.includes('namHocHienTai')) {
			result.NamHocHienTai = thamSoRecord.namHocHienTai;
		}
		if (validRequestedFields.includes('ngayBatDauDKHP')) {
			result.NgayBatDauDKHP = thamSoRecord.ngayBatDauDKHP;
		}
		if (validRequestedFields.includes('ngayKetThucDKHP')) {
			result.NgayKetThucDKHP = thamSoRecord.ngayKetThucDKHP;
		}

		return NextResponse.json(result, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi lấy tham số hệ thống:', error);
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi lấy tham số hệ thống', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}


