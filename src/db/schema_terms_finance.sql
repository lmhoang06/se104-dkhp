-- schema_terms_finance.sql - Terms, enrollment, and finance/reporting tables
-- Covers academic terms, course offerings, enrollments, tuition deadlines, receipts, and reports.
--====================--
CREATE TABLE IF NOT EXISTS "HOCKYTRONGNAM" (
	"MaHocKy" VARCHAR(255) NOT NULL UNIQUE,
	"TenHocKy" VARCHAR(255) NOT NULL,
	PRIMARY KEY("MaHocKy")
);
COMMENT ON TABLE "HOCKYTRONGNAM" IS 'Các loại học kỳ trong năm. Ví dụ: HK1, HK2 hay HK hè';
COMMENT ON COLUMN "HOCKYTRONGNAM"."TenHocKy" IS 'Tên học kỳ ví dụ như HK1, HK2, HK hè';
--====================--
CREATE TABLE IF NOT EXISTS "MONHOCMO" (
	"MaHocKy" VARCHAR(255) NOT NULL,
	"NamHoc" SMALLINT NOT NULL,
	"MaMonHoc" VARCHAR(255) NOT NULL,
	PRIMARY KEY("MaHocKy", "NamHoc")
);
COMMENT ON TABLE "MONHOCMO" IS 'Danh sách các môn học mở trong học kỳ';
CREATE INDEX "MONHOCMO_index_1"
ON "MONHOCMO" ("MaHocKy", "NamHoc", "MaMonHoc");
--====================--
CREATE TABLE IF NOT EXISTS "PHIEUDANGKYHOCPHAN" (
	"MaPhieu" VARCHAR(255) NOT NULL UNIQUE,
	"NgayLap" DATE NOT NULL,
	"MaHocKy" VARCHAR(255) NOT NULL,
	"NamHoc" SMALLINT NOT NULL,
	"MaSinhVien" VARCHAR(255) NOT NULL,
	PRIMARY KEY("MaPhieu")
);
--====================--
CREATE TABLE IF NOT EXISTS "CT_PHIEUDANGKYHOCPHAN" (
	"MaMonHoc" VARCHAR(255) NOT NULL,
	"MaPhieu" VARCHAR(255) NOT NULL,
	"SoTinChi" SMALLINT NOT NULL,
	PRIMARY KEY("MaMonHoc", "MaPhieu")
);
CREATE INDEX "CT_PHIEUDANGKYHOCPHAN_index_2"
ON "CT_PHIEUDANGKYHOCPHAN" ("MaPhieu", "MaMonHoc");
--====================--
CREATE TABLE IF NOT EXISTS "HANDONGHOCPHI" (
	"MaThoiHan" VARCHAR(255) NOT NULL UNIQUE,
	"MaHocKy" VARCHAR(255) NOT NULL,
	"NamHoc" SMALLINT NOT NULL,
	"ThoiHanDong" DATE NOT NULL,
	PRIMARY KEY("MaThoiHan")
);
--====================--
CREATE TABLE IF NOT EXISTS "PHIEUTHUHOCPHI" (
	"MaPhieu" VARCHAR(255) NOT NULL UNIQUE,
	"MaPhieuDangKyHocPhan" VARCHAR(255) NOT NULL,
	"MaSinhVien" VARCHAR(255) NOT NULL,
	"NgayLap" DATE NOT NULL,
	"SoTienThu" MONEY NOT NULL,
	PRIMARY KEY("MaPhieu")
);
COMMENT ON TABLE "PHIEUTHUHOCPHI" IS 'MaSinhVIen của phiếu thu và của mã phiếu ĐKHP trong phiếu thu phải là một';
--====================--
CREATE TABLE IF NOT EXISTS "BAOCAO_KQ_DKHP" (
	"MaBaoCao" VARCHAR(255) NOT NULL UNIQUE,
	"MaHocKy" VARCHAR(255) NOT NULL,
	"NamHoc" SMALLINT NOT NULL,
	PRIMARY KEY("MaBaoCao")
);
--====================--
CREATE TABLE IF NOT EXISTS "CT_BAOCAO_KQ_DKHP" (
	"MaBaoCao" VARCHAR(255) NOT NULL,
	"MaMonHoc" VARCHAR(255) NOT NULL,
	"SLDK" SMALLINT NOT NULL,
	PRIMARY KEY("MaBaoCao", "MaMonHoc")
);
CREATE INDEX "CT_BAOCAO_KQ_DKHP_index_3"
ON "CT_BAOCAO_KQ_DKHP" ("MaBaoCao", "MaMonHoc");
--====================--
CREATE TABLE IF NOT EXISTS "BAOCAO_THUHOCPHI" (
	"MaBaoCao" VARCHAR(255) NOT NULL UNIQUE,
	"MaHocKy" VARCHAR(255) NOT NULL,
	"NamHoc" SMALLINT NOT NULL,
	PRIMARY KEY("MaBaoCao")
);
--====================--
CREATE TABLE IF NOT EXISTS "CT_BAOCAO_THUHOCPHI" (
	"MaBaoCao" VARCHAR(255) NOT NULL,
	"MaSinhVien" VARCHAR(255) NOT NULL,
	"SoTienDangKy" MONEY NOT NULL,
	"SoTienPhaiDong" MONEY NOT NULL,
	"SoTienConLai" MONEY NOT NULL,
	PRIMARY KEY("MaBaoCao", "MaSinhVien")
);
CREATE INDEX "CT_BAOCAO_THUHOCPHI_index_4"
ON "CT_BAOCAO_THUHOCPHI" ("MaBaoCao", "MaSinhVien");
