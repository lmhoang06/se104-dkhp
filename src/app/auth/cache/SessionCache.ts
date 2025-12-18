import type { AccessTokenPayload, ActiveSession, ISessionCache, MaNguoiDung, RefreshId } from '../types';

const MAX_SESSIONS_PER_USER = 3;

type CachedAccess = { payload: AccessTokenPayload; expiresAtMs: number };

type UserSessionIndex = {
	refreshIds: RefreshId[];
};

export class InMemorySessionCache implements ISessionCache {
	private readonly accessCache = new Map<string, CachedAccess>();
	private readonly refreshSessions = new Map<RefreshId, ActiveSession>();
	private readonly userSessions = new Map<MaNguoiDung, UserSessionIndex>();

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
		this.pruneExpired(Date.now());

		this.refreshSessions.set(session.refreshId, session);

		const idx = this.userSessions.get(session.maNguoiDung) ?? { refreshIds: [] };
		idx.refreshIds = idx.refreshIds.filter((id) => id !== session.refreshId);
		idx.refreshIds.push(session.refreshId);
		this.userSessions.set(session.maNguoiDung, idx);

		while (idx.refreshIds.length > MAX_SESSIONS_PER_USER) {
			const evicted = idx.refreshIds.shift();
			if (evicted) this.refreshSessions.delete(evicted);
		}
	}

	isSessionActive(maNguoiDung: MaNguoiDung, refreshId: RefreshId): boolean {
		const session = this.refreshSessions.get(refreshId);
		if (!session) return false;
		if (session.maNguoiDung !== maNguoiDung) return false;
		if (session.expiresAtMs <= Date.now()) return false;
		return true;
	}

	revokeSession(maNguoiDung: MaNguoiDung, refreshId: RefreshId): void {
		this.refreshSessions.delete(refreshId);
		const idx = this.userSessions.get(maNguoiDung);
		if (!idx) return;
		idx.refreshIds = idx.refreshIds.filter((id) => id !== refreshId);
		if (idx.refreshIds.length === 0) this.userSessions.delete(maNguoiDung);
	}

	pruneExpired(nowMs: number): void {
		for (const [token, cached] of this.accessCache.entries()) {
			if (cached.expiresAtMs <= nowMs) this.accessCache.delete(token);
		}

		for (const [refreshId, session] of this.refreshSessions.entries()) {
			if (session.expiresAtMs <= nowMs) {
				this.refreshSessions.delete(refreshId);
				const idx = this.userSessions.get(session.maNguoiDung);
				if (idx) {
					idx.refreshIds = idx.refreshIds.filter((id) => id !== refreshId);
					if (idx.refreshIds.length === 0) this.userSessions.delete(session.maNguoiDung);
				}
			}
		}
	}
}

export const sessionCacheSingleton = (() => {
	const g = globalThis as unknown as { __sessionCache?: InMemorySessionCache };
	g.__sessionCache ??= new InMemorySessionCache();
	return g.__sessionCache;
})();
