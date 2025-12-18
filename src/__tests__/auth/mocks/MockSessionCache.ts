import type {
	AccessTokenPayload,
	ActiveSession,
	ISessionCache,
	MaNguoiDung,
	RefreshId,
} from '@/app/auth/types';

type CachedAccess = { payload: AccessTokenPayload; expiresAtMs: number };

export class MockSessionCache implements ISessionCache {
	private readonly accessCache = new Map<string, CachedAccess>();
	private readonly refreshSessions = new Map<RefreshId, ActiveSession>();

	getCachedAccessToken(token: string): AccessTokenPayload | null {
		const cached = this.accessCache.get(token);
		if (!cached) return null;
		if (cached.expiresAtMs <= Date.now()) {
			this.accessCache.delete(token);
			return null;
		}
		return cached.payload;
	}

	cacheAccessToken(token: string, payload: AccessTokenPayload, expiresAtMs: number): void {
		this.accessCache.set(token, { payload, expiresAtMs });
	}

	registerSession(session: ActiveSession): void {
		this.refreshSessions.set(session.refreshId, session);
	}

	isSessionActive(maNguoiDung: MaNguoiDung, refreshId: RefreshId): boolean {
		const session = this.refreshSessions.get(refreshId);
		if (!session) return false;
		if (session.maNguoiDung !== maNguoiDung) return false;
		if (session.expiresAtMs <= Date.now()) return false;
		return true;
	}

	revokeSession(_maNguoiDung: MaNguoiDung, refreshId: RefreshId): void {
		this.refreshSessions.delete(refreshId);
	}

	pruneExpired(nowMs: number): void {
		for (const [token, cached] of this.accessCache.entries()) {
			if (cached.expiresAtMs <= nowMs) this.accessCache.delete(token);
		}

		for (const [refreshId, session] of this.refreshSessions.entries()) {
			if (session.expiresAtMs <= nowMs) this.refreshSessions.delete(refreshId);
		}
	}
}
