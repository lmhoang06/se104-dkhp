import type {
	IAuthInterceptor,
	ISessionValidator,
	ITokenRenewer,
	ILogoutHandler,
	ClientResult,
	ClientAuthServiceDeps,
} from './interfaces';

/**
 * ClientAuthService - Main orchestrator that coordinates the auth flow.
 * Implements the workflow: validate -> renew -> logout.
 * 
 * Features:
 * - Prevents concurrent renewal requests using promise caching
 * - Handles error cases at each step
 */
export class ClientAuthService implements IAuthInterceptor {
	private readonly sessionValidator: ISessionValidator;
	private readonly tokenRenewer: ITokenRenewer;
	private readonly logoutHandler: ILogoutHandler;

	/**
	 * Cached promise for ongoing renewal to prevent concurrent requests.
	 */
	private renewalPromise: Promise<ClientResult<void>> | null = null;

	constructor(deps: ClientAuthServiceDeps) {
		this.sessionValidator = deps.sessionValidator;
		this.tokenRenewer = deps.tokenRenewer;
		this.logoutHandler = deps.logoutHandler;
	}

	/**
	 * Ensures the user is authenticated before proceeding.
	 * 
	 * Workflow:
	 * 1. Check if session is valid (SessionValidator)
	 * 2. If valid → return success
	 * 3. If invalid → try to renew token (TokenRenewer)
	 * 4. If renewal succeeds → return success
	 * 5. If renewal fails → logout and redirect (LogoutHandler)
	 * 
	 * @returns Promise with result indicating if user is authenticated.
	 */
	async ensureAuthenticated(): Promise<ClientResult<void>> {
		// Step 1: Validate current session
		const validationResult = await this.sessionValidator.validate();

		// Step 2: If valid, return success
		if (validationResult.ok && validationResult.value.authenticated) {
			return { ok: true, value: undefined };
		}

		// Step 3: Session invalid, try to renew
		return this.tryRenewal();
	}

	/**
	 * Attempts to renew the token, preventing concurrent renewal requests.
	 * If renewal fails, triggers logout and redirect.
	 */
	private async tryRenewal(): Promise<ClientResult<void>> {
		// If there's already a renewal in progress, wait for it
		if (this.renewalPromise) {
			return this.renewalPromise;
		}

		// Start new renewal and cache the promise
		this.renewalPromise = this.performRenewal();

		try {
			return await this.renewalPromise;
		} finally {
			// Clear the cached promise when done
			this.renewalPromise = null;
		}
	}

	/**
	 * Performs the actual renewal operation.
	 */
	private async performRenewal(): Promise<ClientResult<void>> {
		const renewResult = await this.tokenRenewer.renew();

		// Step 4: If renewal succeeds, return success
		if (renewResult.ok) {
			return { ok: true, value: undefined };
		}

		// Step 5: Renewal failed, logout and redirect
		await this.logoutHandler.logout();

		return {
			ok: false,
			error: {
				code: 'SESSION_EXPIRED',
				message: 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại',
			},
		};
	}
}

