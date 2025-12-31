-- schema_academics.sql - Academic structures
-- Defines faculties, majors, fee reductions, course types, courses, and curricula.
CREATE TABLE IF NOT EXISTS "KHOA" (
	"MaKhoa" TEXT NOT NULL PRIMARY KEY,
	"TenKhoa" TEXT NOT NULL
);



CREATE TABLE IF NOT EXISTS "NGANH" (
	"MaNganh" TEXT NOT NULL PRIMARY KEY,
	"MaKhoa" TEXT NOT NULL,
	"TenNganh" TEXT NOT NULL
);



CREATE TABLE IF NOT EXISTS "DOITUONG" (
	"MaDoiTuong" TEXT NOT NULL PRIMARY KEY,
	"TenDoiTuong" TEXT NOT NULL,
	"TiLeGiamHocPhi" SMALLINT NOT NULL
);



CREATE TABLE IF NOT EXISTS "SINHVIEN" (
	"MaSinhVien" TEXT NOT NULL UNIQUE,
	"MaNganh" TEXT NOT NULL,
	"MaDoiTuong" TEXT,
	"MaXaPhuongQueQuan" TEXT NOT NULL,
	"MaNguoiDung" TEXT NOT NULL PRIMARY KEY
);



CREATE TABLE IF NOT EXISTS "LOAIMONHOC" (
	"MaLoaiMonHoc" TEXT NOT NULL PRIMARY KEY,
	"TenLoaiMonHoc" TEXT NOT NULL,
	"SoTietMotTinChi" SMALLINT NOT NULL,
	"GiaMotTinChi" MONEY NOT NULL
);



CREATE TABLE IF NOT EXISTS "MONHOC" (
	"MaMonHoc" TEXT NOT NULL PRIMARY KEY,
	"TenMonHoc" TEXT NOT NULL,
	"SoTiet" SMALLINT NOT NULL,
	"MaLoaiMonHoc" TEXT NOT NULL
);



CREATE TABLE IF NOT EXISTS "CHUONGTRINHHOC" (
	"MaNganh" TEXT NOT NULL,
	"MaMonHoc" TEXT NOT NULL,
	-- Thứ tự học kỳ trong thời gian đào tạo. Ví dụ: 1, 2, 3, 4, ...
	"HocKy" SMALLINT NOT NULL,
	PRIMARY KEY("MaNganh", "MaMonHoc")
);

COMMENT ON COLUMN "CHUONGTRINHHOC"."HocKy" IS 'Thứ tự học kỳ trong thời gian đào tạo. Ví dụ: 1, 2, 3, 4, ...';
CREATE INDEX "CHUONGTRINHHOC_index_0"
ON "CHUONGTRINHHOC" ("MaNganh", "MaMonHoc", "HocKy");

