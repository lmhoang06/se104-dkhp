import { getDb } from '@/app/db/drizzle';
import { eq } from 'drizzle-orm';

import { nguoiDung } from '@/db/schema';

import type { IUserRepository, MaNguoiDung, TenDangNhap, UserWithPasswordHash, UserPublic, SinhVien } from '../types';

export class DrizzleUserRepository implements IUserRepository {
	async findByTenDangNhap(tenDangNhap: TenDangNhap): Promise<UserWithPasswordHash | null> {
		const db = getDb();

		const user = await db.query.nguoiDung.findFirst({
			where: (u, { eq }) => eq(u.tenDangNhap, tenDangNhap),
		});

		if (!user) return null;

		return {
			maNguoiDung: user.maNguoiDung,
			hoTen: user.hoTen,
			maVaiTro: user.maVaiTro,
			tenDangNhap: user.tenDangNhap,
			matKhau: user.matKhau,
		};
	}

	async findById(maNguoiDung: MaNguoiDung): Promise<UserPublic | null> {
		const db = getDb();

		const user = await db.query.nguoiDung.findFirst({
			where: (u, { eq }) => eq(u.maNguoiDung, maNguoiDung),
		});

		if (!user) return null;

		return {
			maNguoiDung: user.maNguoiDung,
			hoTen: user.hoTen,
			maVaiTro: user.maVaiTro,
			tenDangNhap: user.tenDangNhap,
		};
	}

	async findStudentByNguoiDungId(maNguoiDung: MaNguoiDung): Promise<SinhVien | null> {
		const db = getDb();

		const student = await db.query.sinhVien.findFirst({
			where: (s, { eq }) => eq(s.maNguoiDung, maNguoiDung),
		});

		return student ?? null;
	}

	async updatePassword(maNguoiDung: MaNguoiDung, matKhauHash: string): Promise<void> {
		const db = getDb();

		await db
			.update(nguoiDung)
			.set({ matKhau: matKhauHash })
			.where(eq(nguoiDung.maNguoiDung, maNguoiDung));
	}
}
