import { getDb } from '@/app/db/drizzle';
import { eq } from 'drizzle-orm';

import { quyenHanVaiTro } from '@/db/schema';

import type { MaVaiTro } from '../types';

export interface IPermissionRepository {
	getPermissionsByRole(maVaiTro: MaVaiTro): Promise<string[]>;
}

export class DrizzlePermissionRepository implements IPermissionRepository {
	async getPermissionsByRole(maVaiTro: MaVaiTro): Promise<string[]> {
		const db = getDb();

		const permissions = await db
			.select({ maQuyenHan: quyenHanVaiTro.maQuyenHan })
			.from(quyenHanVaiTro)
			.where(eq(quyenHanVaiTro.maVaiTro, maVaiTro));

		return permissions.map((p) => p.maQuyenHan);
	}
}

