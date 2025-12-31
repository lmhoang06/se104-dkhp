-- schema_types_roles.sql - Enum and user/role tables
-- Provides role enum, roles, permissions, role-permission links, and users.
CREATE TABLE IF NOT EXISTS "VAITRO" (
	"MaVaiTro" TEXT NOT NULL PRIMARY KEY,
	"TenVaiTro" TEXT NOT NULL,
	"MoTa" TEXT NOT NULL
);



CREATE TABLE IF NOT EXISTS "QUYENHAN" (
	"MaQuyenHan" TEXT NOT NULL PRIMARY KEY,
	"TenQuyenHan" TEXT NOT NULL,
	"MoTa" TEXT NOT NULL
);



CREATE TABLE IF NOT EXISTS "QUYENHAN_VAITRO" (
	"MaVaiTro" TEXT NOT NULL,
	"MaQuyenHan" TEXT NOT NULL,
	PRIMARY KEY("MaVaiTro", "MaQuyenHan")
);



CREATE TABLE IF NOT EXISTS "NGUOIDUNG" (
	"MaNguoiDung" TEXT NOT NULL PRIMARY KEY,
	"HoTen" TEXT NOT NULL,
	-- 0: Nam, 1: Nữ, 2: Khác
	"GioiTinh" SMALLINT NOT NULL,
	"MaVaiTro" TEXT NOT NULL,
	"TenDangNhap" TEXT NOT NULL UNIQUE,
	"MatKhau" TEXT NOT NULL
);


COMMENT ON COLUMN "NGUOIDUNG"."GioiTinh" IS '0: Nam, 1: Nữ, 2: Khác';

