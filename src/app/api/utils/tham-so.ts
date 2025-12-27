import { getDb } from '@/app/db/drizzle';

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
 * @param fields - Array of field names to fetch
 * @returns Object with requested thamso values (PascalCase keys)
 */
export async function fetchThamSo(fields: ThamSoFields[]): Promise<ThamSoResult> {
	const db = getDb();
	
	// Query THAMSO table (single row table)
	const thamSoRecord = await db.query.thamSo.findFirst();
	
	if (!thamSoRecord) {
		throw new Error('Không tìm thấy tham số hệ thống');
	}
	
	const result: ThamSoResult = {};
	
	if (fields.includes('maHocKyHienTai')) {
		result.MaHocKyHienTai = thamSoRecord.maHocKyHienTai;
	}
	if (fields.includes('namHocHienTai')) {
		result.NamHocHienTai = thamSoRecord.namHocHienTai;
	}
	if (fields.includes('ngayBatDauDKHP')) {
		result.NgayBatDauDKHP = thamSoRecord.ngayBatDauDKHP;
	}
	if (fields.includes('ngayKetThucDKHP')) {
		result.NgayKetThucDKHP = thamSoRecord.ngayKetThucDKHP;
	}
	
	return result;
}

