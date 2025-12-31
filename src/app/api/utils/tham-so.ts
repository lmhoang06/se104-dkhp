import { getDb } from '@/app/db/drizzle';
import { eq } from 'drizzle-orm';
import { hocKyTrongNam } from '@/db/schema';

export type ThamSoFields = 'maHocKyHienTai' | 'namHocHienTai' | 'ngayBatDauDKHP' | 'ngayKetThucDKHP';

export type ThamSoResult = {
	MaHocKyHienTai?: string;
	NamHocHienTai?: number;
	NgayBatDauDKHP?: string | null;
	NgayKetThucDKHP?: string | null;
};

/**
 * Fetch thamso values directly from database (for use in API routes).
 * This is more efficient than making HTTP calls to /api/tham-so.
 * 
 * Current MaHocKy is read from MA_HOC_KY_HIEN_TAI environment variable.
 * NamHoc and dates are queried from HOCKYTRONGNAM table.
 * 
 * @param fields - Array of field names to fetch
 * @returns Object with requested thamso values (PascalCase keys)
 */
export async function fetchThamSo(fields: ThamSoFields[]): Promise<ThamSoResult> {
	// Read current MaHocKy from environment variable
	const maHocKyHienTai = process.env.MA_HOC_KY_HIEN_TAI;
	
	if (!maHocKyHienTai) {
		throw new Error('Biến môi trường MA_HOC_KY_HIEN_TAI chưa được thiết lập');
	}
	
	const db = getDb();
	
	// Query HOCKYTRONGNAM table for the current MaHocKy
	const hocKyRecord = await db.query.hocKyTrongNam.findFirst({
		where: eq(hocKyTrongNam.maHocKy, maHocKyHienTai),
	});
	
	if (!hocKyRecord) {
		throw new Error(`Không tìm thấy học kỳ với mã '${maHocKyHienTai}' trong hệ thống`);
	}
	
	const result: ThamSoResult = {};
	
	if (fields.includes('maHocKyHienTai')) {
		result.MaHocKyHienTai = maHocKyHienTai;
	}
	if (fields.includes('namHocHienTai')) {
		result.NamHocHienTai = hocKyRecord.namHoc;
	}
	if (fields.includes('ngayBatDauDKHP')) {
		// date fields from Drizzle are returned as strings in ISO format
		result.NgayBatDauDKHP = hocKyRecord.ngayBatDauDKHP 
			? (typeof hocKyRecord.ngayBatDauDKHP === 'string' 
				? hocKyRecord.ngayBatDauDKHP.split('T')[0] 
				: new Date(hocKyRecord.ngayBatDauDKHP).toISOString().split('T')[0])
			: null;
	}
	if (fields.includes('ngayKetThucDKHP')) {
		// date fields from Drizzle are returned as strings in ISO format
		result.NgayKetThucDKHP = hocKyRecord.ngayKetThucDKHP 
			? (typeof hocKyRecord.ngayKetThucDKHP === 'string' 
				? hocKyRecord.ngayKetThucDKHP.split('T')[0] 
				: new Date(hocKyRecord.ngayKetThucDKHP).toISOString().split('T')[0])
			: null;
	}
	
	return result;
}

