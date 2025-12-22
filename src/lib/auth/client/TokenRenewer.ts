import type { ITokenRenewer, ClientResult, RenewResult } from './interfaces';

/**
 * TokenRenewer - Handles token renewal via /api/gia-han-phien.
 * Single Responsibility: Only handles token refresh operations.
 */
export class TokenRenewer implements ITokenRenewer {
	private readonly renewEndpoint = '/api/gia-han-phien';

	/**
	 * Attempts to renew the access token using the refresh token.
	 * @returns Promise with renewal result.
	 */
	async renew(): Promise<ClientResult<RenewResult>> {
		try {
			const response = await fetch(this.renewEndpoint, {
				method: 'POST',
				credentials: 'include',
			});

			if (!response.ok) {
				const data = await response.json().catch(() => ({}));
				return {
					ok: false,
					error: {
						code: data.code ?? 'RENEWAL_FAILED',
						message: data.message ?? 'Không thể gia hạn phiên',
					},
				};
			}

			return {
				ok: true,
				value: {
					renewed: true,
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

