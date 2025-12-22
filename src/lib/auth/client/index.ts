/**
 * Client-side authentication service module.
 * 
 * Provides automatic session validation, token renewal, and logout handling.
 * Follows SOLID principles with clear separation of concerns.
 * 
 * @example
 * ```typescript
 * // For components that need to ensure authentication
 * import { getClientAuthService } from '@/lib/auth/client';
 * 
 * const authService = getClientAuthService();
 * const result = await authService.ensureAuthenticated();
 * if (!result.ok) {
 *   // User will be redirected automatically
 *   return;
 * }
 * // Proceed with authenticated operation
 * ```
 * 
 * @example
 * ```typescript
 * // For API calls that need authentication
 * import { getAuthenticatedFetch } from '@/lib/auth/client';
 * 
 * const authenticatedFetch = getAuthenticatedFetch();
 * const response = await authenticatedFetch('/api/protected-endpoint', {
 *   method: 'GET',
 * });
 * ```
 */

import { SessionValidator } from './SessionValidator';
import { TokenRenewer } from './TokenRenewer';
import { LogoutHandler, type IRouter } from './LogoutHandler';
import { ClientAuthService } from './ClientAuthService';
import { createAuthenticatedFetch, type AuthenticatedFetchFn } from './AuthenticatedFetch';

// Re-export types
export type {
	ClientResult,
	SessionValidationResult,
	RenewResult,
	ISessionValidator,
	ITokenRenewer,
	ILogoutHandler,
	IAuthInterceptor,
	ClientAuthServiceDeps,
} from './interfaces';

export type { IRouter } from './LogoutHandler';
export type { AuthenticatedFetchFn } from './AuthenticatedFetch';

// Re-export classes for testing and custom implementations
export { SessionValidator } from './SessionValidator';
export { TokenRenewer } from './TokenRenewer';
export { LogoutHandler } from './LogoutHandler';
export { ClientAuthService } from './ClientAuthService';
export { createAuthenticatedFetch } from './AuthenticatedFetch';

/**
 * Singleton instance of the client auth service.
 * Initialized lazily when first accessed.
 */
let clientAuthServiceInstance: ClientAuthService | null = null;

/**
 * Singleton instance of the authenticated fetch function.
 * Initialized lazily when first accessed.
 */
let authenticatedFetchInstance: AuthenticatedFetchFn | null = null;

/**
 * Current router instance.
 * Must be set before using the auth service.
 */
let routerInstance: IRouter | null = null;

/**
 * Sets the router instance to use for navigation.
 * Must be called before using getClientAuthService or getAuthenticatedFetch.
 * 
 * @param router - The router instance (e.g., from useRouter())
 */
export function setRouter(router: IRouter): void {
	routerInstance = router;
	// Reset instances when router changes
	clientAuthServiceInstance = null;
	authenticatedFetchInstance = null;
}

/**
 * Gets the singleton instance of the client auth service.
 * Creates it if it doesn't exist.
 * 
 * @throws Error if router has not been set
 * @returns The client auth service instance
 */
export function getClientAuthService(): ClientAuthService {
	if (clientAuthServiceInstance) {
		return clientAuthServiceInstance;
	}

	if (!routerInstance) {
		throw new Error(
			'Router not set. Call setRouter() before using getClientAuthService(). ' +
			'Example: setRouter(useRouter())'
		);
	}

	const sessionValidator = new SessionValidator();
	const tokenRenewer = new TokenRenewer();
	const logoutHandler = new LogoutHandler(routerInstance);

	clientAuthServiceInstance = new ClientAuthService({
		sessionValidator,
		tokenRenewer,
		logoutHandler,
	});

	return clientAuthServiceInstance;
}

/**
 * Gets the singleton instance of the authenticated fetch function.
 * Creates it if it doesn't exist.
 * 
 * @throws Error if router has not been set
 * @returns The authenticated fetch function
 */
export function getAuthenticatedFetch(): AuthenticatedFetchFn {
	if (authenticatedFetchInstance) {
		return authenticatedFetchInstance;
	}

	const authService = getClientAuthService();
	authenticatedFetchInstance = createAuthenticatedFetch(authService);

	return authenticatedFetchInstance;
}

/**
 * Resets the singleton instances.
 * Useful for testing or when the user logs out.
 */
export function resetAuthInstances(): void {
	clientAuthServiceInstance = null;
	authenticatedFetchInstance = null;
	routerInstance = null;
}

