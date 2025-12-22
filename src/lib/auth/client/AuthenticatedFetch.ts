import type { IAuthInterceptor } from './interfaces';

/**
 * Creates an authenticated fetch wrapper that automatically handles auth.
 * 
 * Features:
 * - Handles 401 responses by attempting renewal
 * - Retries original request after successful token renewal
 * - Maintains same API as standard fetch
 * 
 * @param authInterceptor - The auth interceptor to use for authentication
 * @returns A fetch function that automatically handles auth
 */
export function createAuthenticatedFetch(
	authInterceptor: IAuthInterceptor,
): typeof fetch {
	return async function authenticatedFetch(
		input: RequestInfo | URL,
		init?: RequestInit,
	): Promise<Response> {
		// Ensure credentials are included
		const requestInit: RequestInit = {
			...init,
			credentials: init?.credentials ?? 'include',
		};

		// Make the initial request
		let response = await fetch(input, requestInit);

		// If we get a 401, try to renew and retry
		if (response.status === 401) {
			const authResult = await authInterceptor.ensureAuthenticated();

			// If authentication failed, return the original 401 response
			// (user will be redirected to login by the auth service)
			if (!authResult.ok) {
				return response;
			}

			// Retry the original request with renewed token
			response = await fetch(input, requestInit);
		}

		return response;
	};
}

/**
 * Type for the authenticated fetch function.
 */
export type AuthenticatedFetchFn = ReturnType<typeof createAuthenticatedFetch>;

