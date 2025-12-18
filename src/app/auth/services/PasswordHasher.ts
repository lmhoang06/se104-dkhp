import * as argon2 from 'argon2';

import type { IPasswordHasher } from '../types';

export class Argon2PasswordHasher implements IPasswordHasher {
	async verifyPassword(hash: string, password: string): Promise<boolean> {
		return await argon2.verify(hash, password);
	}

	async hashPassword(password: string): Promise<string> {
		return await argon2.hash(password, {
			type: argon2.argon2id,
			timeCost: 3,
			memoryCost: 2 ** 16,
			parallelism: 4,
		});
	}
}
