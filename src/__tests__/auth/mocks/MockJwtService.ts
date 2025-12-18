import type {
	AccessTokenPayload,
	IJwtService,
	RefreshTokenPayload,
	Result,
} from '@/app/auth/types';

function unauthenticated(message: string): Result<never> {
	return { ok: false, error: { code: 'UNAUTHENTICATED', message } };
}

type StoredToken = {
	kind: 'access' | 'refresh';
	payload: AccessTokenPayload | RefreshTokenPayload;
	expiresAtMs: number;
};

/**
 * In-memory JWT service for tests (no real signing/verifying).
 */
export class MockJwtService implements IJwtService {
	private seq = 0;
	private readonly tokens = new Map<string, StoredToken>();

	invalidate(token: string): void {
		this.tokens.delete(token);
	}

	expireNow(token: string): void {
		const t = this.tokens.get(token);
		if (!t) return;
		t.expiresAtMs = Date.now() - 1;
		this.tokens.set(token, t);
	}

	async signAccessToken(payload: AccessTokenPayload): Promise<{ token: string; expiresAtMs: number }> {
		const now = Date.now();
		const expiresAtMs = now + 60 * 60 * 2 * 1000;
		const token = `mock_access_${++this.seq}`;
		const exp = Math.floor(expiresAtMs / 1000);
		this.tokens.set(token, { kind: 'access', payload: { ...payload, exp }, expiresAtMs });
		return { token, expiresAtMs };
	}

	async signRefreshToken(payload: RefreshTokenPayload): Promise<{ token: string; expiresAtMs: number }> {
		const now = Date.now();
		const expiresAtMs = now + 60 * 60 * 24 * 3 * 1000;
		const token = `mock_refresh_${++this.seq}`;
		const exp = Math.floor(expiresAtMs / 1000);
		this.tokens.set(token, { kind: 'refresh', payload: { ...payload, exp }, expiresAtMs });
		return { token, expiresAtMs };
	}

	async verifyAccessToken(token: string): Promise<Result<AccessTokenPayload>> {
		const stored = this.tokens.get(token);
		if (!stored) return unauthenticated('Token không hợp lệ hoặc đã hết hạn');
		if (stored.kind !== 'access') return unauthenticated('Token không hợp lệ');
		if (stored.expiresAtMs <= Date.now()) return unauthenticated('Token không hợp lệ hoặc đã hết hạn');
		return { ok: true, value: stored.payload as AccessTokenPayload };
	}

	async verifyRefreshToken(token: string): Promise<Result<RefreshTokenPayload>> {
		const stored = this.tokens.get(token);
		if (!stored) return unauthenticated('Refresh token không hợp lệ hoặc đã hết hạn');
		if (stored.kind !== 'refresh') return unauthenticated('Refresh token không hợp lệ');
		if (stored.expiresAtMs <= Date.now()) return unauthenticated('Refresh token không hợp lệ hoặc đã hết hạn');
		return { ok: true, value: stored.payload as RefreshTokenPayload };
	}
}
