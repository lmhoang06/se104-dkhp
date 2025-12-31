import { NextResponse, type NextRequest } from 'next/server';
import { getRouteAccessController } from '@/app/auth/container';
import { fetchThamSo } from '@/app/api/utils/tham-so';

export const runtime = 'nodejs';

/**
 * Lấy các tham số hệ thống.
 * 
 * GET /api/tham-so?thamso=maHocKyHienTai,namHocHienTai
 * Query params:
 *   - thamso: danh sách tên tham số cách nhau bởi dấu phẩy (maHocKyHienTai, namHocHienTai, ngayBatDauDKHP, ngayKetThucDKHP)
 * 
 * MaHocKyHienTai được lấy từ biến môi trường MA_HOC_KY_HIEN_TAI.
 * NamHoc và các ngày được lấy từ bảng HOCKYTRONGNAM.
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
	const validRequestedFields = requestedFields.filter(field => validFields.has(field)) as Array<'maHocKyHienTai' | 'namHocHienTai' | 'ngayBatDauDKHP' | 'ngayKetThucDKHP'>;

	// Nếu không có field hợp lệ nào, trả về object rỗng
	if (validRequestedFields.length === 0) {
		return NextResponse.json({}, { status: 200 });
	}

	try {
		// 4. Fetch tham so using utility function
		const thamSoResult = await fetchThamSo(validRequestedFields);

		// 5. Build response with only requested fields
		const result: Record<string, unknown> = {};

		if (validRequestedFields.includes('maHocKyHienTai') && thamSoResult.MaHocKyHienTai !== undefined) {
			result.MaHocKyHienTai = thamSoResult.MaHocKyHienTai;
		}
		if (validRequestedFields.includes('namHocHienTai') && thamSoResult.NamHocHienTai !== undefined) {
			result.NamHocHienTai = thamSoResult.NamHocHienTai;
		}
		if (validRequestedFields.includes('ngayBatDauDKHP') && thamSoResult.NgayBatDauDKHP !== undefined) {
			result.NgayBatDauDKHP = thamSoResult.NgayBatDauDKHP;
		}
		if (validRequestedFields.includes('ngayKetThucDKHP') && thamSoResult.NgayKetThucDKHP !== undefined) {
			result.NgayKetThucDKHP = thamSoResult.NgayKetThucDKHP;
		}

		return NextResponse.json(result, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi lấy tham số hệ thống:', error);
		
		// Handle specific error cases
		if (error instanceof Error) {
			if (error.message.includes('MA_HOC_KY_HIEN_TAI')) {
				return NextResponse.json(
					{ message: error.message, code: 'SERVER_MISCONFIG' },
					{ status: 500 }
				);
			}
			if (error.message.includes('Không tìm thấy học kỳ')) {
				return NextResponse.json(
					{ message: error.message, code: 'THAMSO_NOT_FOUND' },
					{ status: 404 }
				);
			}
		}
		
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi lấy tham số hệ thống', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}


