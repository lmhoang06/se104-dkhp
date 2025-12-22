import type { UserPublic } from '@/app/auth/types';

/**
 * Result type for client-side operations.
 * Matches the server-side Result<T> pattern for consistency.
 */
export type ClientResult<T> =
	| { ok: true; value: T }
	| { ok: false; error: { code: string; message: string } };

/**
 * Result from session validation.
 */
export type SessionValidationResult = {
	authenticated: boolean;
	user?: UserPublic;
};

/**
 * Result from token renewal.
 */
export type RenewResult = {
	renewed: boolean;
};

/**
 * Interface for session validation.
 * Single Responsibility: Only validates current session state.
 */
export interface ISessionValidator {
	/**
	 * Validates the current session by checking the access token.
	 * @returns Promise with validation result containing authentication status and user data.
	 */
	validate(): Promise<ClientResult<SessionValidationResult>>;
}

/**
 * Interface for token renewal.
 * Single Responsibility: Only handles token refresh operations.
 */
export interface ITokenRenewer {
	/**
	 * Attempts to renew the access token using the refresh token.
	 * @returns Promise with renewal result.
	 */
	renew(): Promise<ClientResult<RenewResult>>;
}

/**
 * Interface for logout handling.
 * Single Responsibility: Only handles logout and redirect.
 */
export interface ILogoutHandler {
	/**
	 * Logs out the user, clears cookies, and redirects to login page.
	 */
	logout(): Promise<void>;
}

/**
 * Interface for authentication interception.
 * Orchestrates the auth flow: validate -> renew -> logout.
 */
export interface IAuthInterceptor {
	/**
	 * Ensures the user is authenticated before proceeding.
	 * If not authenticated, attempts to renew. If renewal fails, logs out.
	 * @returns Promise with result indicating if user is authenticated.
	 */
	ensureAuthenticated(): Promise<ClientResult<void>>;
}

/**
 * Dependencies for ClientAuthService.
 * Following Dependency Inversion Principle.
 */
export interface ClientAuthServiceDeps {
	sessionValidator: ISessionValidator;
	tokenRenewer: ITokenRenewer;
	logoutHandler: ILogoutHandler;
}

