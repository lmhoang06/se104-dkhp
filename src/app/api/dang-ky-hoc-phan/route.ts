import { NextResponse, type NextRequest } from 'next/server';
import { getAuthService, getRouteAccessController } from '@/app/auth/container';
import { authErrorToHttp } from '@/app/auth/services/JwtService';
import { getDb } from '@/app/db/drizzle';
import { phieuDangKyHocPhan, ctPhieuDangKyHocPhan, monHocMo, monHoc, hocKyTrongNam, loaiMonHoc } from '@/db/schema';
import { eq, and, inArray } from 'drizzle-orm';
import { fetchThamSo } from '@/app/api/utils/tham-so';

export const runtime = 'nodejs';

/**
 * Đăng ký học phần cho sinh viên.
 * 
 * POST /api/dang-ky-hoc-phan
 * Body: { maHocKy: string, namHoc: number, danhSachMaMonHoc: string[] }
 */
export async function POST(request: NextRequest) {
	// 1. Kiểm tra quyền truy cập
	const pathname = '/api/dang-ky-hoc-phan';
	const accessToken = request.cookies.get('access_token')?.value;
	const routeAccessController = getRouteAccessController();
	
	const accessResult = await routeAccessController.checkAccess(pathname, accessToken);
	if (!accessResult.allowed) {
		if (accessResult.reason === 'UNAUTHENTICATED') {
			return NextResponse.json({ message: 'Chưa đăng nhập', code: 'UNAUTHENTICATED' }, { status: 401 });
		}
		return NextResponse.json({ message: 'Không có quyền thực hiện thao tác này', code: 'INSUFFICIENT_PERMISSIONS' }, { status: 403 });
	}

	// 2. Lấy thông tin sinh viên
	const authService = getAuthService();
	const userResult = await authService.getMe(accessToken);
	if (!userResult.ok) {
		const mapped = authErrorToHttp(userResult.error);
		return NextResponse.json(mapped.body, { status: mapped.status });
	}

	const sinhVien = userResult.value.sinhVien;
	if (!sinhVien || !sinhVien.maSinhVien) {
		return NextResponse.json(
			{ message: 'Người dùng không phải là sinh viên hoặc thiếu mã sinh viên', code: 'MISSING_STUDENT_INFO' },
			{ status: 400 }
		);
	}

	// 3. Đọc và validate body
	let body: { maHocKy?: string; namHoc?: number; danhSachMaMonHoc?: string[] };
	try {
		body = await request.json();
	} catch {
		return NextResponse.json({ message: 'Body JSON không hợp lệ', code: 'INVALID_INPUT' }, { status: 400 });
	}

	const { maHocKy, namHoc, danhSachMaMonHoc } = body;

	if (!maHocKy || !namHoc || !Array.isArray(danhSachMaMonHoc) || danhSachMaMonHoc.length === 0) {
		return NextResponse.json(
			{ message: 'Thiếu thông tin đăng ký (maHocKy, namHoc, danhSachMaMonHoc)', code: 'INVALID_INPUT' },
			{ status: 400 }
		);
	}

	try {
		// 3.1 Lấy thamso và kiểm tra học kỳ, năm học
		const thamSo = await fetchThamSo(['maHocKyHienTai', 'namHocHienTai', 'ngayBatDauDKHP', 'ngayKetThucDKHP']);
		
		const envMaHocKy = thamSo.MaHocKyHienTai;
		const envNamHoc = thamSo.NamHocHienTai;

		if (!envMaHocKy || envNamHoc === undefined) {
			return NextResponse.json(
				{ message: 'Cấu hình hệ thống lỗi: Thiếu MaHocKyHienTai hoặc NamHocHienTai', code: 'SERVER_MISCONFIG' },
				{ status: 500 }
			);
		}

		if (maHocKy !== envMaHocKy || namHoc !== envNamHoc) {
			return NextResponse.json(
				{ 
					message: `Chỉ được phép đăng ký học phần cho ${envMaHocKy} năm học ${envNamHoc}`, 
					code: 'INVALID_REGISTRATION_PERIOD' 
				},
				{ status: 400 }
			);
		}

		// 3.2 Kiểm tra thời gian đăng ký học phần (period-based)
		const ngayBatDau = thamSo.NgayBatDauDKHP;
		const ngayKetThuc = thamSo.NgayKetThucDKHP;
		
		if (ngayBatDau || ngayKetThuc) {
			const now = new Date();
			const todayDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
			
			// Check start date
			if (ngayBatDau) {
				const startDate = new Date(ngayBatDau);
				const startDateOnly = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
				
				if (todayDate < startDateOnly) {
					return NextResponse.json(
						{ 
							message: `Chưa đến thời gian đăng ký học phần. Thời gian đăng ký bắt đầu từ ${startDateOnly.toLocaleDateString('vi-VN')}`, 
							code: 'REGISTRATION_NOT_STARTED' 
						},
						{ status: 400 }
					);
				}
			}
			
			// Check end date
			if (ngayKetThuc) {
				const endDate = new Date(ngayKetThuc);
				const endDateOnly = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());
				
				if (todayDate > endDateOnly) {
					return NextResponse.json(
						{ 
							message: `Đã hết hạn đăng ký học phần. Thời gian đăng ký kết thúc vào ${endDateOnly.toLocaleDateString('vi-VN')}`, 
							code: 'REGISTRATION_DEADLINE_EXCEEDED' 
						},
						{ status: 400 }
					);
				}
			}
		}
	} catch (error) {
		console.error('Lỗi khi lấy tham số hệ thống:', error);
		if (error instanceof Error && error.message.includes('Không tìm thấy tham số hệ thống')) {
			return NextResponse.json(
				{ message: error.message, code: 'SERVER_MISCONFIG' },
				{ status: 500 }
			);
		}
		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi kiểm tra tham số hệ thống', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}

	// 4. Kiểm tra năm học
	const currentYear = new Date().getFullYear();
	if (namHoc < currentYear) {
		return NextResponse.json(
			{ message: `Năm học không được nhỏ hơn năm hiện tại (${currentYear})`, code: 'INVALID_YEAR' },
			{ status: 400 }
		);
	}

	const db = getDb();

	try {
		// 4.1 Kiểm tra mã học kỳ có tồn tại không
		const validHocKy = await db.query.hocKyTrongNam.findFirst({
			where: eq(hocKyTrongNam.maHocKy, maHocKy),
		});

		if (!validHocKy) {
			return NextResponse.json(
				{ message: `Mã học kỳ '${maHocKy}' không tồn tại trong hệ thống`, code: 'INVALID_HOC_KY' },
				{ status: 400 }
			);
		}

		// 5. Kiểm tra các môn học có trong danh mục môn học mở (MONHOCMO no longer has NamHoc field)
		const openedCourses = await db.query.monHocMo.findMany({
			where: and(
				eq(monHocMo.maHocKy, maHocKy),
				inArray(monHocMo.maMonHoc, danhSachMaMonHoc)
			),
		});

		const openedCourseIds = openedCourses.map(c => c.maMonHoc);
		const invalidCourses = danhSachMaMonHoc.filter(id => !openedCourseIds.includes(id));

		if (invalidCourses.length > 0) {
			return NextResponse.json(
				{ 
					message: `Một số môn học không được mở trong học kỳ này: ${invalidCourses.join(', ')}`, 
					code: 'COURSES_NOT_OPENED',
					invalidCourses 
				},
				{ status: 400 }
			);
		}

		// 6. Lấy thông tin chi tiết môn học để tính số tín chỉ
		const coursesInfo = await db.query.monHoc.findMany({
			where: inArray(monHoc.maMonHoc, danhSachMaMonHoc),
		});

		// 6.0.5 Lấy danh sách loại môn học để xây dựng lookup map
		const uniqueLoaiMonHoc = Array.from(new Set(coursesInfo.map(c => c.maLoaiMonHoc)));
		const loaiMonHocList = await db.query.loaiMonHoc.findMany({
			where: inArray(loaiMonHoc.maLoaiMonHoc, uniqueLoaiMonHoc),
		});
		
		const soTietLookup: Record<string, number> = {};
		for (const loai of loaiMonHocList) {
			soTietLookup[loai.maLoaiMonHoc] = loai.soTietMotTinChi;
		}

		// 6.1 Kiểm tra xem sinh viên đã có phiếu đăng ký cho học kỳ này chưa (PHIEUDANGKYHOCPHAN no longer has NamHoc field)
		const existingPhieu = await db.query.phieuDangKyHocPhan.findFirst({
			where: and(
				eq(phieuDangKyHocPhan.maSinhVien, sinhVien.maSinhVien),
				eq(phieuDangKyHocPhan.maHocKy, maHocKy)
			),
			with: {
				ctPhieuDangKyHocPhan: true
			}
		});

		let maPhieuToUse = existingPhieu?.maPhieu;
		const registeredMonHocIds = existingPhieu?.ctPhieuDangKyHocPhan.map(ct => ct.maMonHoc) || [];
		
		// Lọc ra các môn học chưa đăng ký để thêm mới
		const newMonHocToRegister = coursesInfo.filter(course => !registeredMonHocIds.includes(course.maMonHoc));

		if (newMonHocToRegister.length === 0) {
			return NextResponse.json({
				message: 'Tất cả các môn học đã được đăng ký trước đó',
				data: { maPhieu: maPhieuToUse, registrationDetails: [] }
			}, { status: 200 });
		}

		// 7. Thực hiện đăng ký trong transaction
		const result = await db.transaction(async (tx) => {
			let isNewPhieu = false;
			if (!maPhieuToUse) {
				isNewPhieu = true;

				// Insert vào PHIEUDANGKYHOCPHAN - maPhieu và ngayLap được DB trigger xử lý mặc định (PHIEUDANGKYHOCPHAN no longer has NamHoc field)
				const [inserted] = await tx.insert(phieuDangKyHocPhan).values({
					maHocKy,
					maSinhVien: sinhVien.maSinhVien,
				}).returning({ maPhieu: phieuDangKyHocPhan.maPhieu });

				maPhieuToUse = inserted.maPhieu;
			}

			// Insert vào CT_PHIEUDANGKYHOCPHAN cho các môn học mới
			const registrationDetails = newMonHocToRegister.map(course => {
				const soTietMotTinChi = soTietLookup[course.maLoaiMonHoc];
				
				if (soTietMotTinChi === undefined || soTietMotTinChi <= 0) {
					throw new Error(`Cấu hình hệ thống lỗi: Không tìm thấy số tiết một tín chỉ cho loại môn học '${course.maLoaiMonHoc}' trong cơ sở dữ liệu`);
				}

				const soTinChi = Math.floor(course.soTiet / soTietMotTinChi);

				return {
					maMonHoc: course.maMonHoc,
					maPhieu: maPhieuToUse as string,
					soTinChi,
				};
			});

			await tx.insert(ctPhieuDangKyHocPhan).values(registrationDetails);

			return { maPhieu: maPhieuToUse, registrationDetails, isNewPhieu };
		});

		return NextResponse.json({
			message: result.isNewPhieu ? 'Đăng ký học phần thành công' : 'Đã thêm các môn học mới vào phiếu đăng ký hiện tại',
			data: {
				maPhieu: result.maPhieu,
				registrationDetails: result.registrationDetails
			}
		}, { status: 200 });

	} catch (error) {
		console.error('Lỗi khi đăng ký học phần:', error);
		
		if (error instanceof Error && error.message && error.message.startsWith('Cấu hình hệ thống lỗi')) {
			return NextResponse.json({ message: error.message, code: 'SERVER_MISCONFIG' }, { status: 500 });
		}

		return NextResponse.json(
			{ message: 'Lỗi máy chủ khi thực hiện đăng ký học phần', code: 'INTERNAL_SERVER_ERROR' },
			{ status: 500 }
		);
	}
}

