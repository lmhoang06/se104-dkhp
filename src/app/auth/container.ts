import { sessionCacheSingleton } from './cache/SessionCache';
import { DrizzleUserRepository } from './repositories/UserRepository';
import { AuthService } from './services/AuthService';
import { JoseJwtService } from './services/JwtService';
import { Argon2PasswordHasher } from './services/PasswordHasher';

export function getAuthService(): AuthService {
	const g = globalThis as unknown as { __authService?: AuthService };
	if (g.__authService) return g.__authService;

	g.__authService = new AuthService({
		userRepository: new DrizzleUserRepository(),
		passwordHasher: new Argon2PasswordHasher(),
		jwtService: new JoseJwtService(),
		sessionCache: sessionCacheSingleton,
	});

	return g.__authService;
}
