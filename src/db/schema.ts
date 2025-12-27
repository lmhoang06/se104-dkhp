import { pgTable, varchar, smallint, integer, boolean, date, numeric, index, primaryKey } from 'drizzle-orm/pg-core';
import { relations, sql } from 'drizzle-orm';

// Types and Roles Schema
export const vaiTro = pgTable('VAITRO', {
	maVaiTro: varchar('MaVaiTro', { length: 255 }).notNull().primaryKey(),
	tenVaiTro: varchar('TenVaiTro', { length: 255 }).notNull(),
	moTa: varchar('MoTa', { length: 255 }).notNull(),
});

export const quyenHan = pgTable('QUYENHAN', {
	maQuyenHan: varchar('MaQuyenHan', { length: 255 }).notNull().primaryKey(),
	tenQuyenHan: varchar('TenQuyenHan', { length: 255 }).notNull(),
	moTa: varchar('MoTa', { length: 255 }).notNull(),
});

export const quyenHanVaiTro = pgTable('QUYENHAN_VAITRO', {
	maVaiTro: varchar('MaVaiTro', { length: 255 }).notNull(),
	maQuyenHan: varchar('MaQuyenHan', { length: 255 }).notNull(),
}, (table) => ({
	pk: primaryKey({ columns: [table.maVaiTro, table.maQuyenHan] }),
}));

export const nguoiDung = pgTable('NGUOIDUNG', {
	maNguoiDung: varchar('MaNguoiDung', { length: 255 }).notNull().primaryKey(),
	hoTen: varchar('HoTen', { length: 255 }).notNull(),
	// 0: Nam, 1: Nữ, 2: Khác
	gioiTinh: smallint('GioiTinh').notNull(),
	maVaiTro: varchar('MaVaiTro', { length: 255 }).notNull(),
	tenDangNhap: varchar('TenDangNhap', { length: 255 }).notNull().unique(),
	matKhau: varchar('MatKhau', { length: 255 }).notNull(),
});

// Geographic Schema
export const tinhThanh = pgTable('TINHTHANH', {
	maTinhThanh: varchar('MaTinhThanh', { length: 255 }).notNull().primaryKey(),
	tenTinhThanh: varchar('TenTinhThanh', { length: 255 }).notNull(),
});

export const xaPhuong = pgTable('XAPHUONG', {
	maXaPhuong: varchar('MaXaPhuong', { length: 255 }).notNull().primaryKey(),
	maTinhThanh: varchar('MaTinhThanh', { length: 255 }).notNull(),
	tenXaPhuong: varchar('TenXaPhuong', { length: 255 }).notNull(),
	vungSauVungXa: boolean('VungSauVungXa').notNull().default(false),
});

// Academics Schema
export const khoa = pgTable('KHOA', {
	maKhoa: varchar('MaKhoa', { length: 255 }).notNull().primaryKey(),
	tenKhoa: varchar('TenKhoa', { length: 255 }).notNull(),
});

export const nganh = pgTable('NGANH', {
	maNganh: varchar('MaNganh', { length: 255 }).notNull().primaryKey(),
	maKhoa: varchar('MaKhoa', { length: 255 }).notNull(),
	tenNganh: varchar('TenNganh', { length: 255 }).notNull(),
});

export const doiTuong = pgTable('DOITUONG', {
	maDoiTuong: varchar('MaDoiTuong', { length: 255 }).notNull().primaryKey(),
	tenDoiTuong: varchar('TenDoiTuong', { length: 255 }).notNull(),
	tiLeGiamHocPhi: smallint('TiLeGiamHocPhi').notNull(),
});

export const sinhVien = pgTable('SINHVIEN', {
	maSinhVien: varchar('MaSinhVien', { length: 255 }).notNull().unique(),
	maNganh: varchar('MaNganh', { length: 255 }).notNull(),
	maDoiTuong: varchar('MaDoiTuong', { length: 255 }),
	maXaPhuongQueQuan: varchar('MaXaPhuongQueQuan', { length: 255 }).notNull(),
	maNguoiDung: varchar('MaNguoiDung', { length: 255 }).notNull().primaryKey(),
});

export const loaiMonHoc = pgTable('LOAIMONHOC', {
	maLoaiMonHoc: varchar('MaLoaiMonHoc', { length: 255 }).notNull().primaryKey(),
	tenLoaiMonHoc: varchar('TenLoaiMonHoc', { length: 255 }).notNull(),
	soTietMotTinChi: smallint('SoTietMotTinChi').notNull(),
	// Stored as PostgreSQL MONEY; mapped via numeric in Drizzle
	giaMotTinChi: numeric('GiaMotTinChi').notNull(),
});

export const monHoc = pgTable('MONHOC', {
	maMonHoc: varchar('MaMonHoc', { length: 255 }).notNull().primaryKey(),
	tenMonHoc: varchar('TenMonHoc', { length: 255 }).notNull(),
	soTiet: smallint('SoTiet').notNull(),
	maLoaiMonHoc: varchar('MaLoaiMonHoc', { length: 255 }).notNull(),
});

export const chuongTrinhHoc = pgTable('CHUONGTRINHHOC', {
	maNganh: varchar('MaNganh', { length: 255 }).notNull(),
	maMonHoc: varchar('MaMonHoc', { length: 255 }).notNull(),
	hocKy: smallint('HocKy').notNull(),
}, (table) => ({
	pk: primaryKey({ columns: [table.maNganh, table.maMonHoc] }),
	idx: index('CHUONGTRINHHOC_index_0').on(table.maNganh, table.maMonHoc, table.hocKy),
}));

// Terms and Finance Schema
export const hocKyTrongNam = pgTable('HOCKYTRONGNAM', {
	maHocKy: varchar('MaHocKy', { length: 255 }).notNull().primaryKey(),
	tenHocKy: varchar('TenHocKy', { length: 255 }).notNull(),
});

export const monHocMo = pgTable('MONHOCMO', {
	maHocKy: varchar('MaHocKy', { length: 255 }).notNull(),
	namHoc: smallint('NamHoc').notNull(),
	maMonHoc: varchar('MaMonHoc', { length: 255 }).notNull(),
}, (table) => ({
	pk: primaryKey({ columns: [table.maHocKy, table.namHoc] }),
	idx: index('MONHOCMO_index_1').on(table.maHocKy, table.namHoc, table.maMonHoc),
}));

export const phieuDangKyHocPhan = pgTable('PHIEUDANGKYHOCPHAN', {
	maPhieu: varchar('MaPhieu', { length: 255 }).primaryKey().default(sql`DEFAULT`),
	ngayLap: date('NgayLap').defaultNow(),
	maHocKy: varchar('MaHocKy', { length: 255 }).notNull(),
	namHoc: smallint('NamHoc').notNull(),
	maSinhVien: varchar('MaSinhVien', { length: 255 }).notNull(),
});

export const ctPhieuDangKyHocPhan = pgTable('CT_PHIEUDANGKYHOCPHAN', {
	maMonHoc: varchar('MaMonHoc', { length: 255 }).notNull(),
	maPhieu: varchar('MaPhieu', { length: 255 }).notNull(),
	soTinChi: smallint('SoTinChi').notNull(),
}, (table) => ({
	pk: primaryKey({ columns: [table.maMonHoc, table.maPhieu] }),
	idx: index('CT_PHIEUDANGKYHOCPHAN_index_2').on(table.maPhieu, table.maMonHoc),
}));

export const hanDongHocPhi = pgTable('HANDONGHOCPHI', {
	maThoiHan: varchar('MaThoiHan', { length: 255 }).notNull().primaryKey(),
	maHocKy: varchar('MaHocKy', { length: 255 }).notNull(),
	namHoc: smallint('NamHoc').notNull(),
	thoiHanDong: date('ThoiHanDong').notNull(),
});

export const phieuThuHocPhi = pgTable('PHIEUTHUHOCPHI', {
	maPhieu: varchar('MaPhieu', { length: 255 }).primaryKey().default(sql`DEFAULT`),
	maPhieuDangKyHocPhan: varchar('MaPhieuDangKyHocPhan', { length: 255 }).notNull(),
	maSinhVien: varchar('MaSinhVien', { length: 255 }).notNull(),
	ngayLap: date('NgayLap').defaultNow(),
	// Stored as PostgreSQL MONEY; mapped via numeric in Drizzle
	soTienThu: numeric('SoTienThu').notNull(),
});

export const baoCaoKqDkhp = pgTable('BAOCAO_KQ_DKHP', {
	maBaoCao: varchar('MaBaoCao', { length: 255 }).notNull().primaryKey(),
	maHocKy: varchar('MaHocKy', { length: 255 }).notNull(),
	namHoc: smallint('NamHoc').notNull(),
});

export const ctBaoCaoKqDkhp = pgTable('CT_BAOCAO_KQ_DKHP', {
	maBaoCao: varchar('MaBaoCao', { length: 255 }).notNull(),
	maMonHoc: varchar('MaMonHoc', { length: 255 }).notNull(),
	sldk: smallint('SLDK').notNull(),
}, (table) => ({
	pk: primaryKey({ columns: [table.maBaoCao, table.maMonHoc] }),
	idx: index('CT_BAOCAO_KQ_DKHP_index_3').on(table.maBaoCao, table.maMonHoc),
}));

export const baoCaoThuHocPhi = pgTable('BAOCAO_THUHOCPHI', {
	maBaoCao: varchar('MaBaoCao', { length: 255 }).notNull().primaryKey(),
	maHocKy: varchar('MaHocKy', { length: 255 }).notNull(),
	namHoc: smallint('NamHoc').notNull(),
});

export const ctBaoCaoThuHocPhi = pgTable('CT_BAOCAO_THUHOCPHI', {
	maBaoCao: varchar('MaBaoCao', { length: 255 }).notNull(),
	maSinhVien: varchar('MaSinhVien', { length: 255 }).notNull(),
	// Stored as PostgreSQL MONEY; mapped via numeric in Drizzle
	soTienDangKy: numeric('SoTienDangKy').notNull(),
	soTienPhaiDong: numeric('SoTienPhaiDong').notNull(),
	soTienConLai: numeric('SoTienConLai').notNull(),
}, (table) => ({
	pk: primaryKey({ columns: [table.maBaoCao, table.maSinhVien] }),
	idx: index('CT_BAOCAO_THUHOCPHI_index_4').on(table.maBaoCao, table.maSinhVien),
}));

export const thamSo = pgTable('THAMSO', {
	id: boolean('id').notNull().unique().primaryKey(),
	maHocKyHienTai: varchar('MaHocKyHienTai', { length: 255 }).notNull().unique(),
	namHocHienTai: integer('NamHocHienTai').notNull(),
	ngayBatDauDKHP: date('NgayBatDauDKHP').notNull(),
	ngayKetThucDKHP: date('NgayKetThucDKHP').notNull(),
});

// Relations (optional but recommended for Drizzle)
export const vaiTroRelations = relations(vaiTro, ({ many }) => ({
	quyenHanVaiTro: many(quyenHanVaiTro),
	nguoiDung: many(nguoiDung),
}));

export const quyenHanRelations = relations(quyenHan, ({ many }) => ({
	quyenHanVaiTro: many(quyenHanVaiTro),
}));

export const quyenHanVaiTroRelations = relations(quyenHanVaiTro, ({ one }) => ({
	vaiTro: one(vaiTro, {
		fields: [quyenHanVaiTro.maVaiTro],
		references: [vaiTro.maVaiTro],
	}),
	quyenHan: one(quyenHan, {
		fields: [quyenHanVaiTro.maQuyenHan],
		references: [quyenHan.maQuyenHan],
	}),
}));

export const nguoiDungRelations = relations(nguoiDung, ({ one }) => ({
	vaiTro: one(vaiTro, {
		fields: [nguoiDung.maVaiTro],
		references: [vaiTro.maVaiTro],
	}),
	sinhVien: one(sinhVien, {
		fields: [nguoiDung.maNguoiDung],
		references: [sinhVien.maNguoiDung],
	}),
}));

export const tinhThanhRelations = relations(tinhThanh, ({ many }) => ({
	xaPhuong: many(xaPhuong),
}));

export const xaPhuongRelations = relations(xaPhuong, ({ one, many }) => ({
	tinhThanh: one(tinhThanh, {
		fields: [xaPhuong.maTinhThanh],
		references: [tinhThanh.maTinhThanh],
	}),
	sinhVien: many(sinhVien),
}));

export const khoaRelations = relations(khoa, ({ many }) => ({
	nganh: many(nganh),
}));

export const nganhRelations = relations(nganh, ({ one, many }) => ({
	khoa: one(khoa, {
		fields: [nganh.maKhoa],
		references: [khoa.maKhoa],
	}),
	sinhVien: many(sinhVien),
	chuongTrinhHoc: many(chuongTrinhHoc),
}));

export const doiTuongRelations = relations(doiTuong, ({ many }) => ({
	sinhVien: many(sinhVien),
}));

export const sinhVienRelations = relations(sinhVien, ({ one, many }) => ({
	nganh: one(nganh, {
		fields: [sinhVien.maNganh],
		references: [nganh.maNganh],
	}),
	doiTuong: one(doiTuong, {
		fields: [sinhVien.maDoiTuong],
		references: [doiTuong.maDoiTuong],
	}),
	xaPhuongQueQuan: one(xaPhuong, {
		fields: [sinhVien.maXaPhuongQueQuan],
		references: [xaPhuong.maXaPhuong],
	}),
	nguoiDung: one(nguoiDung, {
		fields: [sinhVien.maNguoiDung],
		references: [nguoiDung.maNguoiDung],
	}),
	phieuDangKyHocPhan: many(phieuDangKyHocPhan),
	phieuThuHocPhi: many(phieuThuHocPhi),
	ctBaoCaoThuHocPhi: many(ctBaoCaoThuHocPhi),
}));

export const loaiMonHocRelations = relations(loaiMonHoc, ({ many }) => ({
	monHoc: many(monHoc),
}));

export const monHocRelations = relations(monHoc, ({ one, many }) => ({
	loaiMonHoc: one(loaiMonHoc, {
		fields: [monHoc.maLoaiMonHoc],
		references: [loaiMonHoc.maLoaiMonHoc],
	}),
	chuongTrinhHoc: many(chuongTrinhHoc),
	monHocMo: many(monHocMo),
	ctPhieuDangKyHocPhan: many(ctPhieuDangKyHocPhan),
	ctBaoCaoKqDkhp: many(ctBaoCaoKqDkhp),
}));

export const chuongTrinhHocRelations = relations(chuongTrinhHoc, ({ one }) => ({
	nganh: one(nganh, {
		fields: [chuongTrinhHoc.maNganh],
		references: [nganh.maNganh],
	}),
	monHoc: one(monHoc, {
		fields: [chuongTrinhHoc.maMonHoc],
		references: [monHoc.maMonHoc],
	}),
}));

export const hocKyTrongNamRelations = relations(hocKyTrongNam, ({ one, many }) => ({
	thamSo: one(thamSo, {
		fields: [hocKyTrongNam.maHocKy],
		references: [thamSo.maHocKyHienTai],
	}),
	monHocMo: many(monHocMo),
	phieuDangKyHocPhan: many(phieuDangKyHocPhan),
	hanDongHocPhi: many(hanDongHocPhi),
	baoCaoKqDkhp: many(baoCaoKqDkhp),
	baoCaoThuHocPhi: many(baoCaoThuHocPhi),
}));

export const monHocMoRelations = relations(monHocMo, ({ one }) => ({
	hocKy: one(hocKyTrongNam, {
		fields: [monHocMo.maHocKy],
		references: [hocKyTrongNam.maHocKy],
	}),
	monHoc: one(monHoc, {
		fields: [monHocMo.maMonHoc],
		references: [monHoc.maMonHoc],
	}),
}));

export const phieuDangKyHocPhanRelations = relations(phieuDangKyHocPhan, ({ one, many }) => ({
	hocKy: one(hocKyTrongNam, {
		fields: [phieuDangKyHocPhan.maHocKy],
		references: [hocKyTrongNam.maHocKy],
	}),
	sinhVien: one(sinhVien, {
		fields: [phieuDangKyHocPhan.maSinhVien],
		references: [sinhVien.maSinhVien],
	}),
	ctPhieuDangKyHocPhan: many(ctPhieuDangKyHocPhan),
	phieuThuHocPhi: many(phieuThuHocPhi),
}));

export const ctPhieuDangKyHocPhanRelations = relations(ctPhieuDangKyHocPhan, ({ one }) => ({
	monHoc: one(monHoc, {
		fields: [ctPhieuDangKyHocPhan.maMonHoc],
		references: [monHoc.maMonHoc],
	}),
	phieuDangKyHocPhan: one(phieuDangKyHocPhan, {
		fields: [ctPhieuDangKyHocPhan.maPhieu],
		references: [phieuDangKyHocPhan.maPhieu],
	}),
}));

export const hanDongHocPhiRelations = relations(hanDongHocPhi, ({ one }) => ({
	hocKy: one(hocKyTrongNam, {
		fields: [hanDongHocPhi.maHocKy],
		references: [hocKyTrongNam.maHocKy],
	}),
}));

export const phieuThuHocPhiRelations = relations(phieuThuHocPhi, ({ one }) => ({
	phieuDangKyHocPhan: one(phieuDangKyHocPhan, {
		fields: [phieuThuHocPhi.maPhieuDangKyHocPhan],
		references: [phieuDangKyHocPhan.maPhieu],
	}),
	sinhVien: one(sinhVien, {
		fields: [phieuThuHocPhi.maSinhVien],
		references: [sinhVien.maSinhVien],
	}),
}));

export const baoCaoKqDkhpRelations = relations(baoCaoKqDkhp, ({ one, many }) => ({
	hocKy: one(hocKyTrongNam, {
		fields: [baoCaoKqDkhp.maHocKy],
		references: [hocKyTrongNam.maHocKy],
	}),
	ctBaoCaoKqDkhp: many(ctBaoCaoKqDkhp),
}));

export const ctBaoCaoKqDkhpRelations = relations(ctBaoCaoKqDkhp, ({ one }) => ({
	baoCao: one(baoCaoKqDkhp, {
		fields: [ctBaoCaoKqDkhp.maBaoCao],
		references: [baoCaoKqDkhp.maBaoCao],
	}),
	monHoc: one(monHoc, {
		fields: [ctBaoCaoKqDkhp.maMonHoc],
		references: [monHoc.maMonHoc],
	}),
}));

export const baoCaoThuHocPhiRelations = relations(baoCaoThuHocPhi, ({ one, many }) => ({
	hocKy: one(hocKyTrongNam, {
		fields: [baoCaoThuHocPhi.maHocKy],
		references: [hocKyTrongNam.maHocKy],
	}),
	ctBaoCaoThuHocPhi: many(ctBaoCaoThuHocPhi),
}));

export const ctBaoCaoThuHocPhiRelations = relations(ctBaoCaoThuHocPhi, ({ one }) => ({
	baoCao: one(baoCaoThuHocPhi, {
		fields: [ctBaoCaoThuHocPhi.maBaoCao],
		references: [baoCaoThuHocPhi.maBaoCao],
	}),
	sinhVien: one(sinhVien, {
		fields: [ctBaoCaoThuHocPhi.maSinhVien],
		references: [sinhVien.maSinhVien],
	}),
}));

export const thamSoRelations = relations(thamSo, ({ one }) => ({
	hocKyHienTai: one(hocKyTrongNam, {
		fields: [thamSo.maHocKyHienTai],
		references: [hocKyTrongNam.maHocKy],
	}),
}));
