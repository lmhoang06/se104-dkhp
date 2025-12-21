-- schema_academics.sql - Academic structures
-- Defines faculties, majors, fee reductions, course types, courses, and curricula.
--====================--
CREATE TABLE IF NOT EXISTS "KHOA" (
	"MaKhoa" VARCHAR(255) NOT NULL UNIQUE,
	"TenKhoa" VARCHAR(255) NOT NULL,
	PRIMARY KEY("MaKhoa")
);
--====================--
CREATE TABLE IF NOT EXISTS "NGANH" (
	"MaNganh" VARCHAR(255) NOT NULL UNIQUE,
	"MaKhoa" VARCHAR(255) NOT NULL,
	"TenNganh" VARCHAR(255) NOT NULL,
	PRIMARY KEY("MaNganh")
);
--====================--
CREATE TABLE IF NOT EXISTS "DOITUONG" (
	"MaDoiTuong" VARCHAR(255) NOT NULL UNIQUE,
	"TenDoiTuong" VARCHAR(255) NOT NULL,
	"TiLeGiamHocPhi" SMALLINT NOT NULL,
	PRIMARY KEY("MaDoiTuong")
);
--====================--
CREATE TABLE IF NOT EXISTS "SINHVIEN" (
	"MaSinhVien" VARCHAR(255) NOT NULL UNIQUE,
	"MaNganh" VARCHAR(255) NOT NULL,
	"MaDoiTuong" VARCHAR(255),
	"MaXaPhuongQueQuan" VARCHAR(255) NOT NULL,
	"MaNguoiDung" VARCHAR(255) NOT NULL,
	PRIMARY KEY("MaNguoiDung")
);
--====================--
CREATE TABLE IF NOT EXISTS "LOAIMONHOC" (
	"MaLoaiMonHoc" VARCHAR(255) NOT NULL UNIQUE,
	"TenLoaiMonHoc" VARCHAR(255) NOT NULL,
	"SoTietMotTinChi" SMALLINT NOT NULL,
	"GiaMotTinChi" MONEY NOT NULL,
	PRIMARY KEY("MaLoaiMonHoc")
);
--====================--
CREATE TABLE IF NOT EXISTS "MONHOC" (
	"MaMonHoc" VARCHAR(255) NOT NULL UNIQUE,
	"TenMonHoc" VARCHAR(255) NOT NULL,
	"SoTiet" SMALLINT NOT NULL,
	"MaLoaiMonHoc" VARCHAR(255) NOT NULL,
	PRIMARY KEY("MaMonHoc")
);
--====================--
CREATE TABLE IF NOT EXISTS "CHUONGTRINHHOC" (
	"MaNganh" VARCHAR(255) NOT NULL,
	"MaMonHoc" VARCHAR(255) NOT NULL,
	"HocKy" SMALLINT NOT NULL,
	PRIMARY KEY("MaNganh", "MaMonHoc")
);
COMMENT ON COLUMN "CHUONGTRINHHOC"."HocKy" IS 'Thứ tự học kỳ trong thời gian đào tạo. Ví dụ: 1, 2, 3, 4, ...';
CREATE INDEX "CHUONGTRINHHOC_index_0"
ON "CHUONGTRINHHOC" ("MaNganh", "MaMonHoc", "HocKy");
