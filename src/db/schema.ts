import { pgTable, text, smallint, boolean, date, numeric, index, primaryKey } from 'drizzle-orm/pg-core';
import { relations, sql } from 'drizzle-orm';

// Types and Roles Schema
export const vaiTro = pgTable('VAITRO', {
	maVaiTro: text('MaVaiTro').notNull().primaryKey(),
	tenVaiTro: text('TenVaiTro').notNull(),
	moTa: text('MoTa').notNull(),
});

export const quyenHan = pgTable('QUYENHAN', {
	maQuyenHan: text('MaQuyenHan').notNull().primaryKey(),
	tenQuyenHan: text('TenQuyenHan').notNull(),
	moTa: text('MoTa').notNull(),
});

export const quyenHanVaiTro = pgTable('QUYENHAN_VAITRO', {
	maVaiTro: text('MaVaiTro').notNull(),
	maQuyenHan: text('MaQuyenHan').notNull(),
}, (table) => ({
	pk: primaryKey({ columns: [table.maVaiTro, table.maQuyenHan] }),
}));

export const nguoiDung = pgTable('NGUOIDUNG', {
	maNguoiDung: text('MaNguoiDung').notNull().primaryKey(),
	hoTen: text('HoTen').notNull(),
	// 0: Nam, 1: Nữ, 2: Khác
	gioiTinh: smallint('GioiTinh').notNull(),
	maVaiTro: text('MaVaiTro').notNull(),
	tenDangNhap: text('TenDangNhap').notNull().unique(),
	matKhau: text('MatKhau').notNull(),
});

// Geographic Schema
export const tinhThanh = pgTable('TINHTHANH', {
	maTinhThanh: text('MaTinhThanh').notNull().primaryKey(),
	tenTinhThanh: text('TenTinhThanh').notNull(),
});

export const xaPhuong = pgTable('XAPHUONG', {
	maXaPhuong: text('MaXaPhuong').notNull().primaryKey(),
	maTinhThanh: text('MaTinhThanh').notNull(),
	tenXaPhuong: text('TenXaPhuong').notNull(),
	vungSauVungXa: boolean('VungSauVungXa').notNull().default(false),
});

// Academics Schema
export const khoa = pgTable('KHOA', {
	maKhoa: text('MaKhoa').notNull().primaryKey(),
	tenKhoa: text('TenKhoa').notNull(),
});

export const nganh = pgTable('NGANH', {
	maNganh: text('MaNganh').notNull().primaryKey(),
	maKhoa: text('MaKhoa').notNull(),
	tenNganh: text('TenNganh').notNull(),
});

export const doiTuong = pgTable('DOITUONG', {
	maDoiTuong: text('MaDoiTuong').notNull().primaryKey(),
	tenDoiTuong: text('TenDoiTuong').notNull(),
	tiLeGiamHocPhi: smallint('TiLeGiamHocPhi').notNull(),
});

export const sinhVien = pgTable('SINHVIEN', {
	maSinhVien: text('MaSinhVien').notNull().unique(),
	maNganh: text('MaNganh').notNull(),
	maDoiTuong: text('MaDoiTuong'),
	maXaPhuongQueQuan: text('MaXaPhuongQueQuan').notNull(),
	maNguoiDung: text('MaNguoiDung').notNull().primaryKey(),
});

export const loaiMonHoc = pgTable('LOAIMONHOC', {
	maLoaiMonHoc: text('MaLoaiMonHoc').notNull().primaryKey(),
	tenLoaiMonHoc: text('TenLoaiMonHoc').notNull(),
	soTietMotTinChi: smallint('SoTietMotTinChi').notNull(),
	// Stored as PostgreSQL MONEY; mapped via numeric in Drizzle
	giaMotTinChi: numeric('GiaMotTinChi').notNull(),
});

export const monHoc = pgTable('MONHOC', {
	maMonHoc: text('MaMonHoc').notNull().primaryKey(),
	tenMonHoc: text('TenMonHoc').notNull(),
	soTiet: smallint('SoTiet').notNull(),
	maLoaiMonHoc: text('MaLoaiMonHoc').notNull(),
});

export const chuongTrinhHoc = pgTable('CHUONGTRINHHOC', {
	maNganh: text('MaNganh').notNull(),
	maMonHoc: text('MaMonHoc').notNull(),
	hocKy: smallint('HocKy').notNull(),
}, (table) => ({
	pk: primaryKey({ columns: [table.maNganh, table.maMonHoc] }),
	idx: index('CHUONGTRINHHOC_index_0').on(table.maNganh, table.maMonHoc, table.hocKy),
}));

// Terms and Finance Schema
export const hocKyTrongNam = pgTable('HOCKYTRONGNAM', {
	maHocKy: text('MaHocKy').notNull().primaryKey(),
	tenHocKy: text('TenHocKy').notNull(),
	namHoc: smallint('NamHoc').notNull(),
	ngayBatDauDKHP: date('NgayBatDauDKHP').notNull(),
	ngayKetThucDKHP: date('NgayKetThucDKHP').notNull(),
	hanDongHocPhi: date('HanDongHocPhi').notNull(),
});

export const monHocMo = pgTable('MONHOCMO', {
	maHocKy: text('MaHocKy').notNull(),
	maMonHoc: text('MaMonHoc').notNull(),
}, (table) => ({
	pk: primaryKey({ columns: [table.maHocKy, table.maMonHoc] }),
	idx: index('MONHOCMO_index_1').on(table.maHocKy, table.maMonHoc),
}));

export const phieuDangKyHocPhan = pgTable('PHIEUDANGKYHOCPHAN', {
	maPhieu: text('MaPhieu').notNull().primaryKey().default(sql`gen_random_uuid()::TEXT`),
	ngayLap: date('NgayLap').notNull().defaultNow(),
	maHocKy: text('MaHocKy').notNull(),
	maSinhVien: text('MaSinhVien').notNull(),
});

export const ctPhieuDangKyHocPhan = pgTable('CT_PHIEUDANGKYHOCPHAN', {
	maMonHoc: text('MaMonHoc').notNull(),
	maPhieu: text('MaPhieu').notNull(),
	soTinChi: smallint('SoTinChi').notNull(),
}, (table) => ({
	pk: primaryKey({ columns: [table.maMonHoc, table.maPhieu] }),
	idx: index('CT_PHIEUDANGKYHOCPHAN_index_2').on(table.maPhieu, table.maMonHoc),
}));

export const phieuThuHocPhi = pgTable('PHIEUTHUHOCPHI', {
	maPhieu: text('MaPhieu').notNull().primaryKey().default(sql`gen_random_uuid()::TEXT`),
	maPhieuDangKyHocPhan: text('MaPhieuDangKyHocPhan').notNull(),
	maSinhVien: text('MaSinhVien').notNull(),
	ngayLap: date('NgayLap').notNull().defaultNow(),
	// Stored as PostgreSQL MONEY; mapped via numeric in Drizzle
	soTienThu: numeric('SoTienThu').notNull(),
});

export const baoCaoKqDkhp = pgTable('BAOCAO_KQ_DKHP', {
	maBaoCao: text('MaBaoCao').notNull().primaryKey().default(sql`gen_random_uuid()::TEXT`),
	maHocKy: text('MaHocKy').notNull(),
});

export const ctBaoCaoKqDkhp = pgTable('CT_BAOCAO_KQ_DKHP', {
	maBaoCao: text('MaBaoCao').notNull(),
	maMonHoc: text('MaMonHoc').notNull(),
	sldk: smallint('SLDK').notNull(),
}, (table) => ({
	pk: primaryKey({ columns: [table.maBaoCao, table.maMonHoc] }),
	idx: index('CT_BAOCAO_KQ_DKHP_index_3').on(table.maBaoCao, table.maMonHoc),
}));

export const baoCaoThuHocPhi = pgTable('BAOCAO_THUHOCPHI', {
	maBaoCao: text('MaBaoCao').notNull().primaryKey().default(sql`gen_random_uuid()::TEXT`),
	maHocKy: text('MaHocKy').notNull(),
});

export const ctBaoCaoThuHocPhi = pgTable('CT_BAOCAO_THUHOCPHI', {
	maBaoCao: text('MaBaoCao').notNull(),
	maSinhVien: text('MaSinhVien').notNull(),
	// Stored as PostgreSQL MONEY; mapped via numeric in Drizzle
	soTienDangKy: numeric('SoTienDangKy').notNull(),
	soTienPhaiDong: numeric('SoTienPhaiDong').notNull(),
	soTienConLai: numeric('SoTienConLai').notNull(),
}, (table) => ({
	pk: primaryKey({ columns: [table.maBaoCao, table.maSinhVien] }),
	idx: index('CT_BAOCAO_THUHOCPHI_index_4').on(table.maBaoCao, table.maSinhVien),
}));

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

export const hocKyTrongNamRelations = relations(hocKyTrongNam, ({ many }) => ({
	monHocMo: many(monHocMo),
	phieuDangKyHocPhan: many(phieuDangKyHocPhan),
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

