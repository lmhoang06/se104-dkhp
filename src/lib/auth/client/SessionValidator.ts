import type { ISessionValidator, ClientResult, SessionValidationResult } from './interfaces';

/**
 * SessionValidator - Validates current session via /api/xac-thuc.
 * Single Responsibility: Only handles session validation.
 */
export class SessionValidator implements ISessionValidator {
	private readonly validateEndpoint = '/api/xac-thuc';

	/**
	 * Validates the current session by calling the authentication API.
	 * @returns Promise with validation result containing authentication status and user data.
	 */
	async validate(): Promise<ClientResult<SessionValidationResult>> {
		try {
			const response = await fetch(this.validateEndpoint, {
				method: 'GET',
				credentials: 'include',
			});

			if (!response.ok) {
				const data = await response.json().catch(() => ({}));
				return {
					ok: false,
					error: {
						code: data.code ?? 'UNAUTHENTICATED',
						message: data.message ?? 'Session không hợp lệ',
					},
				};
			}

			const data = await response.json();
			return {
				ok: true,
				value: {
					authenticated: data.authenticated ?? false,
					user: data.user,
				},
			};
		} catch {
			return {
				ok: false,
				error: {
					code: 'NETWORK_ERROR',
					message: 'Không thể kết nối máy chủ',
				},
			};
		}
	}
}

