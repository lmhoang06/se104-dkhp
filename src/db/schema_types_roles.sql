-- schema_types_roles.sql - Enum and user/role tables
-- Provides role enum, roles, permissions, role-permission links, and users.
CREATE TABLE IF NOT EXISTS "VAITRO" (
	"MaVaiTro" VARCHAR(255) NOT NULL UNIQUE,
	"TenVaiTro" VARCHAR(255) NOT NULL,
	"MoTa" VARCHAR(255) NOT NULL,
	PRIMARY KEY("MaVaiTro")
);
--====================--
CREATE TABLE IF NOT EXISTS "QUYENHAN" (
	"MaQuyenHan" VARCHAR(255) NOT NULL UNIQUE,
	"TenQuyenHan" VARCHAR(255) NOT NULL,
	"MoTa" VARCHAR(255) NOT NULL,
	PRIMARY KEY("MaQuyenHan")
);
--====================--
CREATE TABLE IF NOT EXISTS "QUYENHAN_VAITRO" (
	"MaVaiTro" VARCHAR(255) NOT NULL UNIQUE,
	"MaQuyenHan" VARCHAR(255) NOT NULL,
	PRIMARY KEY("MaVaiTro", "MaQuyenHan")
);
--====================--
CREATE TABLE IF NOT EXISTS "NGUOIDUNG" (
	"MaNguoiDung" VARCHAR(255) NOT NULL UNIQUE,
	"HoTen" VARCHAR(255) NOT NULL,
	-- 0: Nam, 1: Nữ, 2: Khác
	"GioiTinh" SMALLINT NOT NULL,
	"MaVaiTro" VARCHAR(255) NOT NULL,
	"TenDangNhap" VARCHAR(255) NOT NULL UNIQUE,
	"MatKhau" VARCHAR(255) NOT NULL,
	PRIMARY KEY("MaNguoiDung")
);
COMMENT ON COLUMN "NGUOIDUNG"."GioiTinh" IS '0: Nam, 1: Nữ, 2: Khác';
