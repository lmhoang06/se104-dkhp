export type MaNguoiDung = string;
export type TenDangNhap = string;
export type MaVaiTro = string;
export type RefreshId = string;

export type Result<T> = { ok: true; value: T } | { ok: false; error: AuthError };

export type AuthErrorCode =
	| 'INVALID_INPUT'
	| 'INVALID_CREDENTIALS'
	| 'UNAUTHENTICATED'
	| 'SESSION_REVOKED'
	| 'SERVER_MISCONFIG';

export type AuthError = {
	code: AuthErrorCode;
	message: string;
};

export type UserPublic = {
	maNguoiDung: MaNguoiDung;
	hoTen: string;
	maVaiTro: MaVaiTro;
	tenDangNhap: TenDangNhap;
};

export type UserWithPasswordHash = UserPublic & {
	matKhau: string;
};

export type LoginRequestBody = {
	tenDangNhap: string;
	matKhau: string;
};

export type AccessTokenPayload = {
	tokenType: 'access';
	sub: MaNguoiDung;
	tenDangNhap: TenDangNhap;
	hoTen: string;
	maVaiTro: MaVaiTro;
	refreshId: RefreshId;
	exp?: number;
	iat?: number;
};

export type RefreshTokenPayload = {
	tokenType: 'refresh';
	sub: MaNguoiDung;
	tenDangNhap: TenDangNhap;
	hoTen: string;
	maVaiTro: MaVaiTro;
	refreshId: RefreshId;
	exp?: number;
	iat?: number;
};

export type ActiveSession = {
	maNguoiDung: MaNguoiDung;
	refreshId: RefreshId;
	expiresAtMs: number;
	createdAtMs: number;
};

export type SinhVien = {
	maSinhVien: string;
	maNganh: string;
	maDoiTuong: string | null;
	maXaPhuongQueQuan: string;
	maNguoiDung: string;
};

export interface IUserRepository {
	findByTenDangNhap(tenDangNhap: TenDangNhap): Promise<UserWithPasswordHash | null>;
	findById(maNguoiDung: MaNguoiDung): Promise<UserPublic | null>;
	findStudentByNguoiDungId(maNguoiDung: MaNguoiDung): Promise<SinhVien | null>;
	updatePassword(maNguoiDung: MaNguoiDung, matKhauHash: string): Promise<void>;
}

export interface IPasswordHasher {
	verifyPassword(hash: string, password: string): Promise<boolean>;
	hashPassword(password: string): Promise<string>;
}

export interface IJwtService {
	signAccessToken(payload: AccessTokenPayload): Promise<{ token: string; expiresAtMs: number }>;
	signRefreshToken(payload: RefreshTokenPayload): Promise<{ token: string; expiresAtMs: number }>;
	verifyAccessToken(token: string): Promise<Result<AccessTokenPayload>>;
	verifyRefreshToken(token: string): Promise<Result<RefreshTokenPayload>>;
	decodeAccessTokenUnsafe(token: string): AccessTokenPayload | null;
}

export interface ISessionCache {
	getCachedAccessToken(token: string): AccessTokenPayload | null;
	cacheAccessToken(token: string, payload: AccessTokenPayload, expiresAtMs: number): void;
	registerSession(session: ActiveSession): void;
	isSessionActive(maNguoiDung: MaNguoiDung, refreshId: RefreshId): boolean;
	revokeSession(maNguoiDung: MaNguoiDung, refreshId: RefreshId): void;
	pruneExpired(nowMs: number): void;
}

export type LoginSuccess = {
	user: UserPublic;
	accessToken: { token: string; expiresAtMs: number };
	refreshToken: { token: string; expiresAtMs: number };
};

export type RenewSuccess = {
	accessToken: { token: string; expiresAtMs: number };
};

export type AuthorizeSuccess = {
	authenticated: true;
	user: UserPublic;
	refreshId: RefreshId;
};

export type RoutePermissionConfig = {
	permissions: string[] | null;
	type?: 'page' | 'api';
};

export type RoutePermissionsConfig = Record<string, RoutePermissionConfig>;

export type RouteAccessResult = {
	allowed: boolean;
	reason?: string;
};
