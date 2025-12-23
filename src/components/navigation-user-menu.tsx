'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { dispatchAuthEvent, AUTH_EVENTS } from '@/lib/auth/events';
import { UserCircle, LogOut, Loader2, User } from 'lucide-react';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { dropdownNavigationButtons } from '@/configs/navigation-config';

export interface UserData {
	maNguoiDung: string;
	hoTen: string;
	maVaiTro: string;
	tenDangNhap: string;
}

interface NavigationUserMenuProps {
	/**
	 * User data passed from parent component.
	 */
	user: UserData;
	/**
	 * Whether to show minimal menu (only profile link + logout).
	 * When false, shows full dropdown navigation buttons from config.
	 * @default false
	 */
	minimal?: boolean;
}

/**
 * User menu component - Client rendered.
 * Displays user avatar with dropdown menu for logout and navigation.
 * 
 * Modes:
 * - Full (minimal=false): Shows all dropdown navigation buttons from config
 * - Minimal (minimal=true): Shows only profile link and logout
 */
export function NavigationUserMenu({ user, minimal = false }: NavigationUserMenuProps) {
	const router = useRouter();
	const [isLoggingOut, setIsLoggingOut] = React.useState(false);

	/**
	 * Handle logout - call API, delete cookies client-side, redirect
	 */
	async function handleLogout() {
		if (isLoggingOut) return;
		setIsLoggingOut(true);

		try {
			await fetch('/api/dang-xuat', {
				method: 'POST',
				credentials: 'include',
			});
		} catch {
			// Continue with logout even if API fails
		}

		// Delete cookies on client side to ensure they're removed
		document.cookie = 'access_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
		document.cookie = 'refresh_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';

		// Notify navigation bar and others about logout
		dispatchAuthEvent(AUTH_EVENTS.LOGOUT);

		// Redirect to login page
		router.push('/dang-nhap');
	}

	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-primary hover:bg-primary/10 rounded-md transition-all cursor-pointer outline-none"
				disabled={isLoggingOut}
			>
				<UserCircle className="size-5" />
				<span>{user.hoTen}</span>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" className="w-56">
				<DropdownMenuLabel className="font-normal">
					<div className="flex flex-col space-y-1">
						<p className="text-sm font-medium leading-none">{user.hoTen}</p>
						<p className="text-xs leading-none text-muted-foreground">
							{user.tenDangNhap}
						</p>
					</div>
				</DropdownMenuLabel>
				<DropdownMenuSeparator />

				{/* Dropdown navigation buttons - full or minimal based on prop */}
				{minimal ? (
					<DropdownMenuItem asChild>
						<Link href="/thong-tin" className="w-full cursor-pointer">
							<User className="size-4" />
							<span>Thông tin cá nhân</span>
						</Link>
					</DropdownMenuItem>
				) : (
					Object.entries(dropdownNavigationButtons).map(([name, route]) => (
						<DropdownMenuItem key={route} asChild>
							<Link href={route} className="w-full cursor-pointer">
								{name}
							</Link>
						</DropdownMenuItem>
					))
				)}

				<DropdownMenuSeparator />

				{/* Logout button */}
				<DropdownMenuItem
					variant="destructive"
					onClick={handleLogout}
					disabled={isLoggingOut}
					className="cursor-pointer"
				>
					{isLoggingOut ? (
						<Loader2 className="size-4 animate-spin" />
					) : (
						<LogOut className="size-4" />
					)}
					<span>{isLoggingOut ? 'Đang đăng xuất...' : 'Đăng xuất'}</span>
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

