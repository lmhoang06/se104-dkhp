import { NextResponse, type NextRequest } from 'next/server';
import { getRouteAccessController } from '@/app/auth/container';
import { getDb } from '@/app/db/drizzle';
import { nguoiDung, sinhVien, nganh, doiTuong, xaPhuong, vaiTro } from '@/db/schema';
import { eq, sql } from 'drizzle-orm';
import { Argon2PasswordHasher } from '@/app/auth/services/PasswordHasher';

export const runtime = 'nodejs';

/**
 * Lập hồ sơ sinh viên mới.
 * 
 * POST /api/lap-ho-so-sinh-vien
 * Body: { hoTen, gioiTinh, maVaiTro, tenDangNhap, matKhau, maSinhVien, maNganh, maDoiTuong?, maXaPhuongQueQuan }
 */
export async function POST(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/lap-ho-so-sinh-vien';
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
		hoTen?: string;
		gioiTinh?: number;
		maVaiTro?: string;
		tenDangNhap?: string;
		matKhau?: string;
		maSinhVien?: string;
		maNganh?: string;
		maDoiTuong?: string | null;
		maXaPhuongQueQuan?: string;
	};

	try {
		body = await request.json();
	} catch {
		return NextResponse.json({ message: 'Body JSON không hợp lệ', code: 'INVALID_INPUT' }, { status: 400 });
	}

	const { hoTen, gioiTinh, maVaiTro: bodyMaVaiTro, tenDangNhap, matKhau, maSinhVien, maNganh, maDoiTuong, maXaPhuongQueQuan } = body;

	// Validate required fields
	const missingFields: string[] = [];
	if (typeof hoTen !== 'string' || hoTen.trim() === '') missingFields.push('hoTen');
	if (typeof gioiTinh !== 'number' || ![0, 1, 2].includes(gioiTinh)) missingFields.push('gioiTinh');
	if (typeof bodyMaVaiTro !== 'string' || bodyMaVaiTro.trim() === '') missingFields.push('maVaiTro');
	if (typeof tenDangNhap !== 'string' || tenDangNhap.trim() === '') missingFields.push('tenDangNhap');
	if (typeof matKhau !== 'string' || matKhau.trim() === '') missingFields.push('matKhau');
	if (typeof maSinhVien !== 'string' || maSinhVien.trim() === '') missingFields.push('maSinhVien');
	if (typeof maNganh !== 'string' || maNganh.trim() === '') missingFields.push('maNganh');
	if (typeof maXaPhuongQueQuan !== 'string' || maXaPhuongQueQuan.trim() === '') missingFields.push('maXaPhuongQueQuan');

	if (missingFields.length > 0) {
		return NextResponse.json(
			{ message: `Thiếu hoặc không hợp lệ các trường: ${missingFields.join(', ')}`, code: 'INVALID_INPUT' },
			{ status: 400 }
		);
	}

	const db = getDb();

	try {
		// 3. Validate foreign keys exist
		const [validNganh, validXaPhuong, validVaiTro] = await Promise.all([
			db.query.nganh.findFirst({ where: eq(nganh.maNganh, maNganh!) }),
			db.query.xaPhuong.findFirst({ where: eq(xaPhuong.maXaPhuong, maXaPhuongQueQuan!) }),
			db.query.vaiTro.findFirst({ where: eq(vaiTro.maVaiTro, bodyMaVaiTro!) }),
		]);

		if (!validNganh) {
			return NextResponse.json({ message: `Mã ngành '${maNganh}' không tồn tại`, code: 'INVALID_NGANH' }, { status: 400 });
		}
		if (!validXaPhuong) {
			return NextResponse.json({ message: `Mã xã/phường '${maXaPhuongQueQuan}' không tồn tại`, code: 'INVALID_XA_PHUONG' }, { status: 400 });
		}
		if (!validVaiTro) {
			return NextResponse.json({ message: `Mã vai trò '${bodyMaVaiTro}' không tồn tại`, code: 'INVALID_VAI_TRO' }, { status: 400 });
		}

		// Validate optional maDoiTuong if provided
		if (maDoiTuong !== undefined && maDoiTuong !== null) {
			const validDoiTuong = await db.query.doiTuong.findFirst({ where: eq(doiTuong.maDoiTuong, maDoiTuong) });
			if (!validDoiTuong) {
				return NextResponse.json({ message: `Mã đối tượng '${maDoiTuong}' không tồn tại`, code: 'INVALID_DOI_TUONG' }, { status: 400 });
			}
		}

		// 4. Check for duplicate tenDangNhap
		const existingUser = await db.query.nguoiDung.findFirst({
			where: eq(nguoiDung.tenDangNhap, tenDangNhap!),
		});
		if (existingUser) {
			return NextResponse.json({ message: `Tên đăng nhập '${tenDangNhap}' đã tồn tại`, code: 'DUPLICATE_TEN_DANG_NHAP' }, { status: 400 });
		}

		// 5. Check for duplicate maSinhVien
		const existingStudent = await db.query.sinhVien.findFirst({
			where: eq(sinhVien.maSinhVien, maSinhVien!),
		});
		if (existingStudent) {
			return NextResponse.json({ message: `Mã sinh viên '${maSinhVien}' đã tồn tại`, code: 'DUPLICATE_MA_SINH_VIEN' }, { status: 400 });
		}

		// 6. Hash password
		const passwordHasher = new Argon2PasswordHasher();
		const hashedPassword = await passwordHasher.hashPassword(matKhau!);

		// 7. Insert NguoiDung and SinhVien in a transaction
		const result = await db.transaction(async (tx) => {
			// Insert NguoiDung with sql`DEFAULT` for maNguoiDung - let DB default handle it
			const [insertedNguoiDung] = await tx.insert(nguoiDung).values({
				maNguoiDung: sql`DEFAULT`,
				hoTen: hoTen!,
				gioiTinh: gioiTinh!,
				maVaiTro: bodyMaVaiTro!,
				tenDangNhap: tenDangNhap!,
				matKhau: hashedPassword,
			}).returning({ maNguoiDung: nguoiDung.maNguoiDung });

			// Insert SinhVien with the returned maNguoiDung
			await tx.insert(sinhVien).values({
				maSinhVien: maSinhVien!,
				maNganh: maNganh!,
				maDoiTuong: maDoiTuong ?? null,
				maXaPhuongQueQuan: maXaPhuongQueQuan!,
				maNguoiDung: insertedNguoiDung.maNguoiDung,
			});

			return {
				maNguoiDung: insertedNguoiDung.maNguoiDung,
				maSinhVien: maSinhVien!,
			};
		});

		return NextResponse.json({
			message: 'Lập hồ sơ sinh viên thành công',
			data: result,
		}, { status: 201 });

	} catch (error) {
		console.error('Lỗi khi lập hồ sơ sinh viên:', error);

		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi lập hồ sơ sinh viên', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

