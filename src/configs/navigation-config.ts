/**
 * Navigation configuration for button groups.
 * Each group maps button names to their corresponding routes.
 */

export type NavigationButtonGroup = Record<string, string>;

/**
 * Configuration for center navigation button groups.
 * Switch between groups using the `buttonGroup` prop on the Navigation component.
 */
export const navigationButtonGroups: Record<string, NavigationButtonGroup> = {
	sinhvien: {
		// 'Trang chủ': '/trang-chu',
		'Đăng ký học phần': '/dang-ky-hoc-phan',
		'Kết quả đăng ký học phần': '/ket-qua-dang-ky-hoc-phan',
		'Thông tin học phí': '/thong-tin-hoc-phi',
		'Thanh toán học phí': '/thanh-toan-hoc-phi',
	},
	quantri: {
		// 'Trang chủ': '/trang-chu',
		'Quản lý sinh viên': '/quan-ly-sinh-vien',
		'Quản lý môn học': '/quan-ly-mon-hoc',
		'Quản lý mở môn học': '/quan-ly-mo-mon-hoc',
		'Quản lý chương trình học': '/quan-ly-chuong-trinh-hoc',
		'Quản lý học phí': '/quan-ly-hoc-phi',
		'Tra cứu phiếu đăng ký học phần': '/tra-cuu-phieu-dang-ky-hoc-phan',
		'Tra cứu phiếu thu học phí': '/tra-cuu-phieu-thu-hoc-phi',
		'Báo cáo tổng hợp': '/bao-cao',
	},
};

/**
 * Dropdown menu navigation buttons (same for all users).
 */
export const dropdownNavigationButtons: NavigationButtonGroup = {
	'Thông tin cá nhân': '/thong-tin',
};

/**
 * Get navigation buttons for a specific group.
 * @param group - The button group identifier (e.g., 'sinhvien', 'quantri')
 * @returns The button group configuration or undefined if not found
 */
export function getNavigationButtons(group: string): NavigationButtonGroup | undefined {
	return navigationButtonGroups[group];
}

