import { SignJWT, jwtVerify, decodeJwt } from 'jose';

import type {
	AccessTokenPayload,
	AuthError,
	IJwtService,
	RefreshTokenPayload,
	Result,
} from '../types';

const ACCESS_EXPIRES_SECONDS = 60 * 60 * 2;
const REFRESH_EXPIRES_SECONDS = 60 * 60 * 24 * 3;

function serverMisconfig(message: string): Result<never> {
	return { ok: false, error: { code: 'SERVER_MISCONFIG', message } };
}

function unauthenticated(message: string): Result<never> {
	return { ok: false, error: { code: 'UNAUTHENTICATED', message } };
}

function getSecret(): Uint8Array {
	const secret = process.env.JWT_SECRET;
	if (!secret) {
		throw new Error('JWT_SECRET environment variable is not set');
	}
	return new TextEncoder().encode(secret);
}

function isNonEmptyString(v: unknown): v is string {
	return typeof v === 'string' && v.trim().length > 0;
}

function parseAccessPayload(payload: Record<string, unknown>): AccessTokenPayload | null {
	if (payload.tokenType !== 'access') return null;
	if (!isNonEmptyString(payload.sub)) return null;
	if (!isNonEmptyString(payload.tenDangNhap)) return null;
	if (!isNonEmptyString(payload.hoTen)) return null;
	if (!isNonEmptyString(payload.maVaiTro)) return null;
	if (!isNonEmptyString(payload.refreshId)) return null;
	const exp = typeof payload.exp === 'number' ? payload.exp : undefined;
	const iat = typeof payload.iat === 'number' ? payload.iat : undefined;

	return {
		tokenType: 'access',
		sub: payload.sub,
		tenDangNhap: payload.tenDangNhap,
		hoTen: payload.hoTen,
		maVaiTro: payload.maVaiTro,
		refreshId: payload.refreshId,
		exp,
		iat,
	};
}

function parseRefreshPayload(payload: Record<string, unknown>): RefreshTokenPayload | null {
	if (payload.tokenType !== 'refresh') return null;
	if (!isNonEmptyString(payload.sub)) return null;
	if (!isNonEmptyString(payload.tenDangNhap)) return null;
	if (!isNonEmptyString(payload.hoTen)) return null;
	if (!isNonEmptyString(payload.maVaiTro)) return null;
	if (!isNonEmptyString(payload.refreshId)) return null;
	const exp = typeof payload.exp === 'number' ? payload.exp : undefined;
	const iat = typeof payload.iat === 'number' ? payload.iat : undefined;

	return {
		tokenType: 'refresh',
		sub: payload.sub,
		tenDangNhap: payload.tenDangNhap,
		hoTen: payload.hoTen,
		maVaiTro: payload.maVaiTro,
		refreshId: payload.refreshId,
		exp,
		iat,
	};
}

export class JoseJwtService implements IJwtService {
	async signAccessToken(payload: AccessTokenPayload): Promise<{ token: string; expiresAtMs: number }> {
		const nowMs = Date.now();
		const token = await new SignJWT(payload)
			.setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
			.setIssuedAt()
			.setExpirationTime(`${ACCESS_EXPIRES_SECONDS}s`)
			.sign(getSecret());

		return { token, expiresAtMs: nowMs + ACCESS_EXPIRES_SECONDS * 1000 };
	}

	async signRefreshToken(payload: RefreshTokenPayload): Promise<{ token: string; expiresAtMs: number }> {
		const nowMs = Date.now();
		const token = await new SignJWT(payload)
			.setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
			.setIssuedAt()
			.setExpirationTime(`${REFRESH_EXPIRES_SECONDS}s`)
			.sign(getSecret());

		return { token, expiresAtMs: nowMs + REFRESH_EXPIRES_SECONDS * 1000 };
	}

	async verifyAccessToken(token: string): Promise<Result<AccessTokenPayload>> {
		let secret: Uint8Array;
		try {
			secret = getSecret();
		} catch (e) {
			return serverMisconfig((e as Error).message);
		}

		try {
			const { payload } = await jwtVerify(token, secret);
			const parsed = parseAccessPayload(payload as Record<string, unknown>);
			if (!parsed) return unauthenticated('Token không hợp lệ');
			return { ok: true, value: parsed };
		} catch {
			return unauthenticated('Token không hợp lệ hoặc đã hết hạn');
		}
	}

	async verifyRefreshToken(token: string): Promise<Result<RefreshTokenPayload>> {
		let secret: Uint8Array;
		try {
			secret = getSecret();
		} catch (e) {
			return serverMisconfig((e as Error).message);
		}

		try {
			const { payload } = await jwtVerify(token, secret);
			const parsed = parseRefreshPayload(payload as Record<string, unknown>);
			if (!parsed) return unauthenticated('Refresh token không hợp lệ');
			return { ok: true, value: parsed };
		} catch {
			return unauthenticated('Refresh token không hợp lệ hoặc đã hết hạn');
		}
	}

	decodeAccessTokenUnsafe(token: string): AccessTokenPayload | null {
		try {
			const payload = decodeJwt(token);
			return parseAccessPayload(payload as Record<string, unknown>);
		} catch {
			return null;
		}
	}
}

export const jwtConfig = {
	accessExpiresSeconds: ACCESS_EXPIRES_SECONDS,
	refreshExpiresSeconds: REFRESH_EXPIRES_SECONDS,
};

export function authErrorToHttp(error: AuthError): { status: number; body: { message: string; code: string } } {
	switch (error.code) {
		case 'INVALID_INPUT':
			return { status: 400, body: { message: error.message, code: error.code } };
		case 'INVALID_CREDENTIALS':
			return { status: 401, body: { message: error.message, code: error.code } };
		case 'UNAUTHENTICATED':
		case 'SESSION_REVOKED':
			return { status: 401, body: { message: error.message, code: error.code } };
		case 'SERVER_MISCONFIG':
			return { status: 500, body: { message: error.message, code: error.code } };
		default:
			return { status: 500, body: { message: 'Lỗi máy chủ', code: 'SERVER_ERROR' } };
	}
}
