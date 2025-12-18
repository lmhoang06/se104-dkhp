import { getDb } from '@/app/db/drizzle';

import type { IUserRepository, TenDangNhap, UserWithPasswordHash } from '../types';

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
}
