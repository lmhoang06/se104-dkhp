import routePermissionsConfig from '@/configs/route-permissions.json';

import type { IPermissionRepository } from '../repositories/PermissionRepository';
import type { RouteAccessResult, RoutePermissionConfig, RoutePermissionsConfig } from '../types';
import type { AuthService } from './AuthService';

export class RouteAccessController {
	private config: RoutePermissionsConfig;

	constructor(
		private readonly deps: {
			authService: AuthService;
			permissionRepository: IPermissionRepository;
		},
	) {
		// Load config at construction time - imported directly from JSON
		this.config = routePermissionsConfig as RoutePermissionsConfig;
	}

	private getRouteConfig(pathname: string): RoutePermissionConfig | null {
		return this.config[pathname] || null;
	}

	async checkAccess(
		pathname: string,
		accessToken: string | undefined,
	): Promise<RouteAccessResult> {
		const routeConfig = this.getRouteConfig(pathname);

		// If route is not in config, allow access
		if (!routeConfig) {
			return { allowed: true };
		}

		// Route requires authentication - check if user is authenticated
		const authResult = await this.deps.authService.authorize(accessToken);
		if (!authResult.ok) {
			return { allowed: false, reason: 'UNAUTHENTICATED' };
		}

		const user = authResult.value.user;

		// If permissions is null or empty array, any logged-in user can access
		if (!routeConfig.permissions || routeConfig.permissions.length === 0) {
			return { allowed: true };
		}

		// Fetch user's permissions based on their role
		const userPermissions = await this.deps.permissionRepository.getPermissionsByRole(
			user.maVaiTro,
		);

		// Check if user has at least one of the required permissions
		const hasPermission = routeConfig.permissions.some((requiredPermission) =>
			userPermissions.includes(requiredPermission),
		);

		if (!hasPermission) {
			return { allowed: false, reason: 'INSUFFICIENT_PERMISSIONS' };
		}

		return { allowed: true };
	}
}

