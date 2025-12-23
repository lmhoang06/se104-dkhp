import type { ILogoutHandler } from './interfaces';
import { dispatchAuthEvent, AUTH_EVENTS } from '@/lib/auth/events';

/**
 * Router interface for navigation.
 * Follows Dependency Inversion Principle - depends on abstraction.
 */
export interface IRouter {
	push(path: string): void;
}

/**
 * LogoutHandler - Handles logout via /api/dang-xuat and redirects to /dang-nhap.
 * Single Responsibility: Only handles logout and redirect.
 */
export class LogoutHandler implements ILogoutHandler {
	private readonly logoutEndpoint = '/api/dang-xuat';
	private readonly loginPath = '/dang-nhap';

	constructor(private readonly router: IRouter) {}

	/**
	 * Logs out the user, clears cookies, and redirects to login page.
	 */
	async logout(): Promise<void> {
		try {
			await fetch(this.logoutEndpoint, {
				method: 'POST',
				credentials: 'include',
			});
		} catch {
			// Continue with logout even if API fails
		}

		// Clear cookies client-side as fallback
		this.clearCookies();

		// Notify navigation bar and other components about logout
		dispatchAuthEvent(AUTH_EVENTS.LOGOUT);

		// Redirect to login page
		this.router.push(this.loginPath);
	}

	/**
	 * Clears authentication cookies on the client side.
	 */
	private clearCookies(): void {
		if (typeof document === 'undefined') return;
		
		document.cookie = 'access_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
		document.cookie = 'refresh_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
	}
}

