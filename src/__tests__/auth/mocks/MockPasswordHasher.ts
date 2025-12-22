import type { IPasswordHasher } from '@/app/auth/types';

/**
 * Simple password hasher for tests.
 * Convention: stored "hash" is just the plain password (or `hash:<password>`).
 */
export class MockPasswordHasher implements IPasswordHasher {
	async verifyPassword(hash: string, password: string): Promise<boolean> {
		return hash === password || hash === `hash:${password}`;
	}

	async hashPassword(password: string): Promise<string> {
		return `hash:${password}`;
	}
}
