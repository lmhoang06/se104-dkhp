import { randomUUID } from 'crypto';

import type {
	AuthorizeSuccess,
	AuthErrorCode,
	IJwtService,
	IPasswordHasher,
	ISessionCache,
	IUserRepository,
	LoginSuccess,
	MaNguoiDung,
	RefreshId,
	RenewSuccess,
	Result,
	TenDangNhap,
	UserPublic,
	SinhVien,
} from '../types';

const ACCESS_VERIFY_CACHE_MS = 30_000;

function err(code: AuthErrorCode, message: string): Result<never> {
	return { ok: false, error: { code, message } };
}

function ok<T>(value: T): Result<T> {
	return { ok: true, value };
}

function isNonEmptyString(v: unknown): v is string {
	return typeof v === 'string' && v.trim().length > 0;
}

function payloadToUser(payload: {
	sub: MaNguoiDung;
	tenDangNhap: TenDangNhap;
	hoTen: string;
	maVaiTro: string;
}): UserPublic {
	return {
		maNguoiDung: payload.sub,
		tenDangNhap: payload.tenDangNhap,
		hoTen: payload.hoTen,
		maVaiTro: payload.maVaiTro,
	};
}

function expSecondsToMs(exp?: number): number | null {
	if (!exp) return null;
	if (!Number.isFinite(exp)) return null;
	return exp * 1000;
}

export class AuthService {
	constructor(
		private readonly deps: {
			userRepository: IUserRepository;
			passwordHasher: IPasswordHasher;
			jwtService: IJwtService;
			sessionCache: ISessionCache;
		},
	) {}

	async login(input: { tenDangNhap?: unknown; matKhau?: unknown }): Promise<Result<LoginSuccess>> {
		if (!isNonEmptyString(input.tenDangNhap) || !isNonEmptyString(input.matKhau)) {
			return err('INVALID_INPUT', 'Thiếu tên đăng nhập hoặc mật khẩu');
		}

		const tenDangNhap = input.tenDangNhap.trim();
		const matKhau = input.matKhau;

		const user = await this.deps.userRepository.findByTenDangNhap(tenDangNhap);
		if (!user) return err('INVALID_CREDENTIALS', 'Tên đăng nhập hoặc mật khẩu không đúng');

		const okPass = await this.deps.passwordHasher.verifyPassword(user.matKhau, matKhau);
		if (!okPass) return err('INVALID_CREDENTIALS', 'Tên đăng nhập hoặc mật khẩu không đúng');

		const refreshId = randomUUID();

		const refreshToken = await this.deps.jwtService.signRefreshToken({
			tokenType: 'refresh',
			sub: user.maNguoiDung,
			tenDangNhap: user.tenDangNhap,
			hoTen: user.hoTen,
			maVaiTro: user.maVaiTro,
			refreshId,
		});

		this.deps.sessionCache.registerSession({
			maNguoiDung: user.maNguoiDung,
			refreshId,
			expiresAtMs: refreshToken.expiresAtMs,
			createdAtMs: Date.now(),
		});

		const accessToken = await this.deps.jwtService.signAccessToken({
			tokenType: 'access',
			sub: user.maNguoiDung,
			tenDangNhap: user.tenDangNhap,
			hoTen: user.hoTen,
			maVaiTro: user.maVaiTro,
			refreshId,
		});

		this.deps.sessionCache.cacheAccessToken(accessToken.token, {
			tokenType: 'access',
			sub: user.maNguoiDung,
			tenDangNhap: user.tenDangNhap,
			hoTen: user.hoTen,
			maVaiTro: user.maVaiTro,
			refreshId,
		}, accessToken.expiresAtMs);

		return ok({
			user: {
				maNguoiDung: user.maNguoiDung,
				hoTen: user.hoTen,
				maVaiTro: user.maVaiTro,
				tenDangNhap: user.tenDangNhap,
			},
			accessToken,
			refreshToken,
		});
	}

	async authorize(accessToken: string | undefined): Promise<Result<AuthorizeSuccess>> {
		if (!accessToken) return err('UNAUTHENTICATED', 'Chưa đăng nhập');

		this.deps.sessionCache.pruneExpired(Date.now());

		const cached = this.deps.sessionCache.getCachedAccessToken(accessToken);
		if (cached) {
			if (!this.deps.sessionCache.isSessionActive(cached.sub, cached.refreshId)) {
				return err('SESSION_REVOKED', 'Phiên đã hết hiệu lực');
			}

			return ok({
				authenticated: true,
				user: payloadToUser(cached),
				refreshId: cached.refreshId,
			});
		}

		const verified = await this.deps.jwtService.verifyAccessToken(accessToken);
		if (!verified.ok) return verified;

		const payload = verified.value;
		if (!this.deps.sessionCache.isSessionActive(payload.sub, payload.refreshId)) {
			return err('SESSION_REVOKED', 'Phiên đã hết hiệu lực');
		}

		const nowMs = Date.now();
		const expMs = expSecondsToMs(payload.exp);
		const cacheUntilMs = expMs ? Math.min(expMs, nowMs + ACCESS_VERIFY_CACHE_MS) : nowMs + ACCESS_VERIFY_CACHE_MS;
		this.deps.sessionCache.cacheAccessToken(accessToken, payload, cacheUntilMs);

		return ok({
			authenticated: true,
			user: payloadToUser(payload),
			refreshId: payload.refreshId,
		});
	}

	async renew(refreshToken: string | undefined): Promise<Result<RenewSuccess>> {
		if (!refreshToken) return err('UNAUTHENTICATED', 'Chưa có refresh token');

		this.deps.sessionCache.pruneExpired(Date.now());

		const verified = await this.deps.jwtService.verifyRefreshToken(refreshToken);
		if (!verified.ok) return verified;

		const payload = verified.value;
		if (!this.deps.sessionCache.isSessionActive(payload.sub, payload.refreshId)) {
			return err('SESSION_REVOKED', 'Phiên đã hết hiệu lực');
		}

		const accessToken = await this.deps.jwtService.signAccessToken({
			tokenType: 'access',
			sub: payload.sub,
			tenDangNhap: payload.tenDangNhap,
			hoTen: payload.hoTen,
			maVaiTro: payload.maVaiTro,
			refreshId: payload.refreshId,
		});

		this.deps.sessionCache.cacheAccessToken(accessToken.token, {
			tokenType: 'access',
			sub: payload.sub,
			tenDangNhap: payload.tenDangNhap,
			hoTen: payload.hoTen,
			maVaiTro: payload.maVaiTro,
			refreshId: payload.refreshId,
		}, accessToken.expiresAtMs);

		return ok({ accessToken });
	}

	async logout(input: { accessToken?: string; refreshToken?: string }): Promise<Result<{ revoked: boolean }>> {
		this.deps.sessionCache.pruneExpired(Date.now());

		const candidates: Array<{ maNguoiDung: MaNguoiDung; refreshId: RefreshId }> = [];

		if (input.refreshToken) {
			const r = await this.deps.jwtService.verifyRefreshToken(input.refreshToken);
			if (r.ok) candidates.push({ maNguoiDung: r.value.sub, refreshId: r.value.refreshId });
		}

		if (candidates.length === 0 && input.accessToken) {
			const a = await this.deps.jwtService.verifyAccessToken(input.accessToken);
			if (a.ok) candidates.push({ maNguoiDung: a.value.sub, refreshId: a.value.refreshId });
		}

		for (const c of candidates) {
			this.deps.sessionCache.revokeSession(c.maNguoiDung, c.refreshId);
		}

		return ok({ revoked: candidates.length > 0 });
	}

	async getMe(accessToken: string | undefined): Promise<Result<{ thongTinCoBan: UserPublic; sinhVien?: SinhVien | null }>> {
		if (!accessToken) return err('UNAUTHENTICATED', 'Chưa đăng nhập');

		const payload = this.deps.jwtService.decodeAccessTokenUnsafe(accessToken);
		if (!payload) return err('UNAUTHENTICATED', 'Token không hợp lệ');

		const user = await this.deps.userRepository.findById(payload.sub);
		if (!user) return err('SERVER_MISCONFIG', 'Người dùng không tồn tại');

		let sinhVienData: SinhVien | null = null;
		if (user.maVaiTro === 'SINHVIEN') {
			sinhVienData = await this.deps.userRepository.findStudentByNguoiDungId(user.maNguoiDung);
		}

		return ok({
			thongTinCoBan: user,
			sinhVien: sinhVienData,
		});
	}

	async changePassword(input: {
		accessToken?: unknown;
		matKhauHienTai?: unknown;
		matKhauMoi?: unknown;
	}): Promise<Result<{ changed: boolean }>> {
		// Input validation
		if (!isNonEmptyString(input.matKhauHienTai) || !isNonEmptyString(input.matKhauMoi)) {
			return err('INVALID_INPUT', 'Thiếu hoặc sai định dạng mật khẩu');
		}

		// Authenticate user
		const authResult = await this.authorize(input.accessToken as string | undefined);
		if (!authResult.ok) {
			return authResult;
		}

		const user = authResult.value.user;

		// Fetch user with password hash
		const userWithPassword = await this.deps.userRepository.findByTenDangNhap(user.tenDangNhap);
		if (!userWithPassword) {
			return err('SERVER_MISCONFIG', 'Người dùng không tồn tại');
		}

		// Verify current password
		const currentPasswordValid = await this.deps.passwordHasher.verifyPassword(
			userWithPassword.matKhau,
			input.matKhauHienTai,
		);
		if (!currentPasswordValid) {
			return err('INVALID_CREDENTIALS', 'Mật khẩu hiện tại không đúng');
		}

		// Hash new password and update
		try {
			const newPasswordHash = await this.deps.passwordHasher.hashPassword(input.matKhauMoi);
			await this.deps.userRepository.updatePassword(user.maNguoiDung, newPasswordHash);
		} catch {
			return err('SERVER_MISCONFIG', 'Lỗi cập nhật mật khẩu');
		}

		return ok({ changed: true });
	}
}
