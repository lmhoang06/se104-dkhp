import { sessionCacheSingleton } from './cache/SessionCache';
import { DrizzlePermissionRepository } from './repositories/PermissionRepository';
import type { IPermissionRepository } from './repositories/PermissionRepository';
import { DrizzleUserRepository } from './repositories/UserRepository';
import { RouteAccessController } from './services/RouteAccessController';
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

export function getPermissionRepository(): IPermissionRepository {
	const g = globalThis as unknown as { __permissionRepository?: IPermissionRepository };
	if (g.__permissionRepository) return g.__permissionRepository;

	g.__permissionRepository = new DrizzlePermissionRepository();

	return g.__permissionRepository;
}

export function getRouteAccessController(): RouteAccessController {
	const g = globalThis as unknown as { __routeAccessController?: RouteAccessController };
	if (g.__routeAccessController) return g.__routeAccessController;

	g.__routeAccessController = new RouteAccessController({
		authService: getAuthService(),
		permissionRepository: getPermissionRepository(),
	});

	return g.__routeAccessController;
}
