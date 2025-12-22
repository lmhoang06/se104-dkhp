import { NextResponse, type NextRequest } from 'next/server';

import { getDb } from '@/app/db/drizzle';
import { xaPhuong } from '@/db/schema';

export const runtime = 'nodejs';

/**
 * Lấy thông tin địa chỉ quê quán theo mã xã/phường.
 *
 * Input (GET): /api/dia-chi?maXaPhuong=...
 * Success: 200 + { tenXaPhuong, tenTinhThanh, vungSauVungXa }
 * Fail:
 *  - 400 + { message } nếu thiếu mã xã/phường
 *  - 404 + { message } nếu không tìm thấy
 *  - 500 + { message } nếu lỗi máy chủ
 */
export async function GET(request: NextRequest) {
	const searchParams = request.nextUrl.searchParams;
	const maXaPhuong = searchParams.get('maXaPhuong');

	if (!maXaPhuong || !maXaPhuong.trim()) {
		return NextResponse.json(
			{ message: 'Thiếu mã xã/phường (maXaPhuong)' },
			{ status: 400 },
		);
	}

	const db = getDb();

	try {
		const result = await db.query.xaPhuong.findFirst({
			where: (x, { eq }) => eq(x.maXaPhuong, maXaPhuong.trim()),
			with: { tinhThanh: true },
		});

		if (!result) {
			return NextResponse.json(
				{ message: 'Không tìm thấy thông tin địa chỉ' },
				{ status: 404 },
			);
		}

		return NextResponse.json(
			{
				tenXaPhuong: result.tenXaPhuong,
				tenTinhThanh: result.tinhThanh?.tenTinhThanh ?? null,
				vungSauVungXa: result.vungSauVungXa,
			},
			{ status: 200 },
		);
	} catch {
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi lấy thông tin địa chỉ' },
			{ status: 500 },
		);
	}
}


