-- schema_terms_finance.sql - Terms, enrollment, and finance/reporting tables
-- Covers academic terms, course offerings, enrollments, tuition deadlines, receipts, and reports.
CREATE TABLE IF NOT EXISTS "HOCKYTRONGNAM" (
	"MaHocKy" TEXT NOT NULL PRIMARY KEY,
	-- Tên học kỳ ví dụ như HK1, HK2, HK hè
	"TenHocKy" TEXT NOT NULL,
	"NamHoc" SMALLINT NOT NULL,
	"NgayBatDauDKHP" DATE NOT NULL,
	"NgayKetThucDKHP" DATE NOT NULL,
	"HanDongHocPhi" DATE NOT NULL
);

COMMENT ON TABLE "HOCKYTRONGNAM" IS 'Các loại học kỳ trong năm. Ví dụ: HK1, HK2 hay HK hè';
COMMENT ON COLUMN "HOCKYTRONGNAM"."TenHocKy" IS 'Tên học kỳ ví dụ như HK1, HK2, HK hè';


CREATE TABLE IF NOT EXISTS "MONHOCMO" (
	"MaHocKy" TEXT NOT NULL,
	"MaMonHoc" TEXT NOT NULL,
	PRIMARY KEY("MaHocKy", "MaMonHoc")
);

COMMENT ON TABLE "MONHOCMO" IS 'Danh sách các môn học mở trong học kỳ';
CREATE INDEX "MONHOCMO_index_1"
ON "MONHOCMO" ("MaHocKy", "MaMonHoc");

CREATE TABLE IF NOT EXISTS "PHIEUDANGKYHOCPHAN" (
	"MaPhieu" TEXT NOT NULL PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
	"NgayLap" DATE NOT NULL DEFAULT CURRENT_DATE,
	"MaHocKy" TEXT NOT NULL,
	"MaSinhVien" TEXT NOT NULL
);



CREATE TABLE IF NOT EXISTS "CT_PHIEUDANGKYHOCPHAN" (
	"MaMonHoc" TEXT NOT NULL,
	"MaPhieu" TEXT NOT NULL,
	"SoTinChi" SMALLINT NOT NULL,
	PRIMARY KEY("MaMonHoc", "MaPhieu")
);


CREATE INDEX "CT_PHIEUDANGKYHOCPHAN_index_2"
ON "CT_PHIEUDANGKYHOCPHAN" ("MaPhieu", "MaMonHoc");

CREATE TABLE IF NOT EXISTS "PHIEUTHUHOCPHI" (
	"MaPhieu" TEXT NOT NULL PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
	"MaPhieuDangKyHocPhan" TEXT NOT NULL,
	"MaSinhVien" TEXT NOT NULL,
	"NgayLap" DATE NOT NULL DEFAULT CURRENT_DATE,
	"SoTienThu" MONEY NOT NULL
);

COMMENT ON TABLE "PHIEUTHUHOCPHI" IS 'MaSinhVIen của phiếu thu và của mã phiếu ĐKHP trong phiếu thu phải là một';



CREATE TABLE IF NOT EXISTS "BAOCAO_KQ_DKHP" (
	"MaBaoCao" TEXT NOT NULL PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
	"MaHocKy" TEXT NOT NULL
);



CREATE TABLE IF NOT EXISTS "CT_BAOCAO_KQ_DKHP" (
	"MaBaoCao" TEXT NOT NULL,
	"MaMonHoc" TEXT NOT NULL,
	"SLDK" SMALLINT NOT NULL,
	PRIMARY KEY("MaBaoCao", "MaMonHoc")
);


CREATE INDEX "CT_BAOCAO_KQ_DKHP_index_3"
ON "CT_BAOCAO_KQ_DKHP" ("MaBaoCao", "MaMonHoc");

CREATE TABLE IF NOT EXISTS "BAOCAO_THUHOCPHI" (
	"MaBaoCao" TEXT NOT NULL PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
	"MaHocKy" TEXT NOT NULL
);



CREATE TABLE IF NOT EXISTS "CT_BAOCAO_THUHOCPHI" (
	"MaBaoCao" TEXT NOT NULL,
	"MaSinhVien" TEXT NOT NULL,
	"SoTienDangKy" MONEY NOT NULL,
	"SoTienPhaiDong" MONEY NOT NULL,
	"SoTienConLai" MONEY NOT NULL,
	PRIMARY KEY("MaBaoCao", "MaSinhVien")
);


CREATE INDEX "CT_BAOCAO_THUHOCPHI_index_4"
ON "CT_BAOCAO_THUHOCPHI" ("MaBaoCao", "MaSinhVien");

