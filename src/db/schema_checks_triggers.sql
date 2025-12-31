-- schema_checks_triggers.sql - CHECK constraints and triggers for data validation
-- Provides data validation constraints and automatic field population triggers.
--====================--
-- HOCKYTRONGNAM CHECK constraints
ALTER TABLE "HOCKYTRONGNAM"
ADD CONSTRAINT "HOCKYTRONGNAM_NamHoc_check" CHECK ("NamHoc" >= 2000);

ALTER TABLE "HOCKYTRONGNAM"
ADD CONSTRAINT "HOCKYTRONGNAM_NgayBatDauDKHP_check" CHECK ("NgayBatDauDKHP" <= "NgayKetThucDKHP");

ALTER TABLE "HOCKYTRONGNAM"
ADD CONSTRAINT "HOCKYTRONGNAM_HanDongHocPhi_year_check" CHECK (EXTRACT(YEAR FROM "HanDongHocPhi") >= "NamHoc");

ALTER TABLE "HOCKYTRONGNAM"
ADD CONSTRAINT "HOCKYTRONGNAM_NgayBatDauDKHP_year_check" CHECK (EXTRACT(YEAR FROM "NgayBatDauDKHP") >= "NamHoc");

ALTER TABLE "HOCKYTRONGNAM"
ADD CONSTRAINT "HOCKYTRONGNAM_NgayKetThucDKHP_year_check" CHECK (EXTRACT(YEAR FROM "NgayKetThucDKHP") >= "NamHoc");

--====================--
-- CT_PHIEUDANGKYHOCPHAN CHECK constraints
ALTER TABLE "CT_PHIEUDANGKYHOCPHAN"
ADD CONSTRAINT "CT_PHIEUDANGKYHOCPHAN_SoTinChi_check" CHECK ("SoTinChi" >= 0);

--====================--
-- CT_BAOCAO_KQ_DKHP CHECK constraints
ALTER TABLE "CT_BAOCAO_KQ_DKHP"
ADD CONSTRAINT "CT_BAOCAO_KQ_DKHP_SLDK_check" CHECK ("SLDK" >= 0);

--====================--
-- CT_BAOCAO_THUHOCPHI CHECK constraints
ALTER TABLE "CT_BAOCAO_THUHOCPHI"
ADD CONSTRAINT "CT_BAOCAO_THUHOCPHI_SoTienDangKy_check" CHECK (CAST("SoTienDangKy" AS NUMERIC) >= 0);

ALTER TABLE "CT_BAOCAO_THUHOCPHI"
ADD CONSTRAINT "CT_BAOCAO_THUHOCPHI_SoTienPhaiDong_check" CHECK (CAST("SoTienPhaiDong" AS NUMERIC) >= 0);

--====================--
-- LOAIMONHOC CHECK constraints
ALTER TABLE "LOAIMONHOC"
ADD CONSTRAINT "LOAIMONHOC_SoTietMotTinChi_check" CHECK ("SoTietMotTinChi" >= 0);

ALTER TABLE "LOAIMONHOC"
ADD CONSTRAINT "LOAIMONHOC_GiaMotTinChi_check" CHECK (CAST("GiaMotTinChi" AS NUMERIC) >= 0);

--====================--
-- MONHOC CHECK constraints
ALTER TABLE "MONHOC"
ADD CONSTRAINT "MONHOC_SoTiet_check" CHECK ("SoTiet" >= 0);

--====================--
-- CHUONGTRINHHOC CHECK constraints
ALTER TABLE "CHUONGTRINHHOC"
ADD CONSTRAINT "CHUONGTRINHHOC_HocKy_check" CHECK ("HocKy" >= 1);

--====================--
-- NGUOIDUNG CHECK constraints
ALTER TABLE "NGUOIDUNG"
ADD CONSTRAINT "NGUOIDUNG_GioiTinh_check" CHECK ("GioiTinh" IN (0, 1, 2));

--====================--
-- PHIEUTHUHOCPHI CHECK constraints
ALTER TABLE "PHIEUTHUHOCPHI"
ADD CONSTRAINT "PHIEUTHUHOCPHI_SoTienThu_check" CHECK (CAST("SoTienThu" AS NUMERIC) >= 0);

--====================--
-- PHIEUDANGKYHOCPHAN Triggers
-- Function to always set NgayLap to CURRENT_DATE and MaPhieu to UUID
CREATE OR REPLACE FUNCTION "set_phieu_dang_ky_defaults"()
RETURNS TRIGGER AS $$
BEGIN
	NEW."NgayLap" := CURRENT_DATE;
	NEW."MaPhieu" := gen_random_uuid()::TEXT;
	RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "phieu_dang_ky_before_insert"
BEFORE INSERT ON "PHIEUDANGKYHOCPHAN"
FOR EACH ROW
EXECUTE FUNCTION "set_phieu_dang_ky_defaults"();

--====================--
-- PHIEUTHUHOCPHI Triggers
-- Function to always set NgayLap to CURRENT_DATE and MaPhieu to UUID
CREATE OR REPLACE FUNCTION "set_phieu_thu_defaults"()
RETURNS TRIGGER AS $$
BEGIN
	NEW."NgayLap" := CURRENT_DATE;
	NEW."MaPhieu" := gen_random_uuid()::TEXT;
	RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "phieu_thu_before_insert"
BEFORE INSERT ON "PHIEUTHUHOCPHI"
FOR EACH ROW
EXECUTE FUNCTION "set_phieu_thu_defaults"();

--====================--
-- CT_PHIEUDANGKYHOCPHAN Triggers
-- Function to validate that MaMonHoc exists in MONHOCMO with matching MaHocKy from PHIEUDANGKYHOCPHAN
CREATE OR REPLACE FUNCTION "validate_ct_phieu_dang_ky_mon_hoc"()
RETURNS TRIGGER AS $$
DECLARE
	v_ma_hoc_ky TEXT;
BEGIN
	-- Get MaHocKy from PHIEUDANGKYHOCPHAN using MaPhieu
	SELECT "MaHocKy" INTO v_ma_hoc_ky
	FROM "PHIEUDANGKYHOCPHAN"
	WHERE "MaPhieu" = NEW."MaPhieu";
	
	-- Check if PHIEUDANGKYHOCPHAN record exists
	IF v_ma_hoc_ky IS NULL THEN
		RAISE EXCEPTION 'Phiếu đăng ký học phần với mã phiếu % không tồn tại', NEW."MaPhieu";
	END IF;
	
	-- Check if MONHOCMO has a record with matching MaHocKy and MaMonHoc
	IF NOT EXISTS (
		SELECT 1
		FROM "MONHOCMO"
		WHERE "MaHocKy" = v_ma_hoc_ky
		AND "MaMonHoc" = NEW."MaMonHoc"
	) THEN
		RAISE EXCEPTION 'Môn học % không được mở trong học kỳ % của phiếu đăng ký học phần', NEW."MaMonHoc", v_ma_hoc_ky;
	END IF;
	
	RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "ct_phieu_dang_ky_before_insert"
BEFORE INSERT ON "CT_PHIEUDANGKYHOCPHAN"
FOR EACH ROW
EXECUTE FUNCTION "validate_ct_phieu_dang_ky_mon_hoc"();

--====================--
-- BAOCAO_KQ_DKHP Triggers
-- Function to always set MaBaoCao to UUID
CREATE OR REPLACE FUNCTION "set_baocao_kq_dkhp_defaults"()
RETURNS TRIGGER AS $$
BEGIN
	NEW."MaBaoCao" := gen_random_uuid()::TEXT;
	RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "baocao_kq_dkhp_before_insert"
BEFORE INSERT ON "BAOCAO_KQ_DKHP"
FOR EACH ROW
EXECUTE FUNCTION "set_baocao_kq_dkhp_defaults"();

--====================--
-- BAOCAO_THUHOCPHI Triggers
-- Function to always set MaBaoCao to UUID
CREATE OR REPLACE FUNCTION "set_baocao_thu_hoc_phi_defaults"()
RETURNS TRIGGER AS $$
BEGIN
	NEW."MaBaoCao" := gen_random_uuid()::TEXT;
	RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "baocao_thu_hoc_phi_before_insert"
BEFORE INSERT ON "BAOCAO_THUHOCPHI"
FOR EACH ROW
EXECUTE FUNCTION "set_baocao_thu_hoc_phi_defaults"();

