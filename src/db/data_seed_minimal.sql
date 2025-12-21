-- data_seed_minimal.sql - Minimal seed data (no geo seeds)
-- Inserts small starter rows for core lookup tables; TINHTHANH/XAPHUONG excluded.
--====================--
INSERT INTO "VAITRO" ("MaVaiTro", "TenVaiTro", "MoTa") VALUES
('SV', 'Sinh viên', 'Vai trò sinh viên'),
('QTV', 'Quản trị viên', 'Vai trò quản trị');
--====================--
INSERT INTO "QUYENHAN" ("MaQuyenHan", "TenQuyenHan", "MoTa") VALUES
('VIEW', 'Xem dữ liệu', 'Quyền xem cơ bản'),
('EDIT', 'Chỉnh sửa dữ liệu', 'Quyền chỉnh sửa cơ bản');
--====================--
INSERT INTO "QUYENHAN_VAITRO" ("MaVaiTro", "MaQuyenHan") VALUES
('SV', 'VIEW'),
('QTV', 'VIEW'),
('QTV', 'EDIT');
--====================--
INSERT INTO "KHOA" ("MaKhoa", "TenKhoa") VALUES
('CNTT', 'Khoa Công nghệ Thông tin');
--====================--
INSERT INTO "NGANH" ("MaNganh", "MaKhoa", "TenNganh") VALUES
('CNPM', 'CNTT', 'Công nghệ phần mềm');
--====================--
INSERT INTO "LOAIMONHOC" ("MaLoaiMonHoc", "TenLoaiMonHoc", "SoTietMotTinChi", "GiaMotTinChi") VALUES
('LT', 'Lý thuyết', 15, 1200000),
('TH', 'Thực hành', 15, 1200000);
--====================--
INSERT INTO "DOITUONG" ("MaDoiTuong", "TenDoiTuong", "TiLeGiamHocPhi") VALUES
('DT00', 'Không ưu đãi', 0),
('DT50', 'Giảm 50%', 50);
--====================--
INSERT INTO "HOCKYTRONGNAM" ("MaHocKy", "TenHocKy") VALUES
('HK1', 'Học kỳ 1'),
('HK2', 'Học kỳ 2');
