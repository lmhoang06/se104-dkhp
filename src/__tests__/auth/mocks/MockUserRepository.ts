import type { IUserRepository, TenDangNhap, UserWithPasswordHash } from '@/app/auth/types';

export class MockUserRepository implements IUserRepository {
	private readonly usersByUsername = new Map<TenDangNhap, UserWithPasswordHash>();

	setUser(user: UserWithPasswordHash): void {
		this.usersByUsername.set(user.tenDangNhap, user);
	}

	clear(): void {
		this.usersByUsername.clear();
	}

	async findByTenDangNhap(tenDangNhap: TenDangNhap): Promise<UserWithPasswordHash | null> {
		return this.usersByUsername.get(tenDangNhap) ?? null;
	}
}
