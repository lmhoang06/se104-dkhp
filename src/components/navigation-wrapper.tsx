'use client';

import * as React from 'react';
import Link from 'next/link';
import { NavigationLogo } from './navigation-logo';
import { NavigationButtons } from './navigation-buttons';
import { NavigationUserMenu, type UserData } from './navigation-user-menu';
import { ThemeSwitch } from './theme-switch';
import { AUTH_EVENTS } from '@/lib/auth/events';
import { getNavigationButtons, type NavigationButtonGroup } from '@/configs/navigation-config';
import roleNavigationMap from '@/configs/role-navigation-map.json';

/**
 * Get the navigation button group for a user role.
 * @param role - The user's role (maVaiTro)
 * @returns The button group name or undefined if not mapped
 */
function getButtonGroupForRole(role: string): string | undefined {
	const map = roleNavigationMap as Record<string, string>;
	return map[role];
}

type NavigationWrapperProps = {
	/**
	 * Optional user data coming from the server layout.
	 * When provided, we use it directly instead of fetching from the API.
	 */
	user?: UserData | null;
};

/**
 * Navigation wrapper component - Client rendered.
 * Automatically determines button group based on logged-in user's role.
 * 
 * Behavior:
 * - Not logged in: Only logo shown
 * - Logged in with mapped role: Logo + buttons + full user menu
 * - Logged in with unmapped role: Logo + minimal user menu (profile + logout)
 */
export function NavigationWrapper({ user: initialUser }: NavigationWrapperProps) {
	const [user, setUser] = React.useState<UserData | null>(initialUser ?? null);
	const [isLoading, setIsLoading] = React.useState(!initialUser);
	const [buttons, setButtons] = React.useState<NavigationButtonGroup | undefined>(undefined);

	const fetchUser = React.useCallback(async (isRefresh = false) => {
		if (!isRefresh && initialUser) {
			setUser(initialUser);
			const buttonGroup = getButtonGroupForRole(initialUser.maVaiTro);
			if (buttonGroup) {
				const groupButtons = getNavigationButtons(buttonGroup);
				setButtons(groupButtons);
			}
			setIsLoading(false);
			return;
		}

		try {
			const res = await fetch('/api/xac-thuc', {
				credentials: 'include',
			});
			if (res.ok) {
				const data = await res.json();
				if (data.authenticated && data.user) {
					setUser(data.user);
					// Get button group based on user's role
					const buttonGroup = getButtonGroupForRole(data.user.maVaiTro);
					if (buttonGroup) {
						const groupButtons = getNavigationButtons(buttonGroup);
						setButtons(groupButtons);
					}
				} else {
					setUser(null);
					setButtons(undefined);
				}
			} else {
				setUser(null);
				setButtons(undefined);
			}
		} catch {
			// Silently fail - user is not authenticated
			setUser(null);
			setButtons(undefined);
		} finally {
			setIsLoading(false);
		}
	}, [initialUser]);

	// Fetch user data on mount
	React.useEffect(() => {
		fetchUser();
	}, [fetchUser]);

	// Listen to auth events
	React.useEffect(() => {
		const handleLogin = () => {
			setIsLoading(true);
			fetchUser(true);
		};

		const handleLogout = () => {
			setUser(null);
			setButtons(undefined);
			setIsLoading(false);
		};

		window.addEventListener(AUTH_EVENTS.LOGIN, handleLogin);
		window.addEventListener(AUTH_EVENTS.LOGOUT, handleLogout);

		return () => {
			window.removeEventListener(AUTH_EVENTS.LOGIN, handleLogin);
			window.removeEventListener(AUTH_EVENTS.LOGOUT, handleLogout);
		};
	}, [fetchUser]);

	// User is logged in (regardless of role mapping)
	const isLoggedIn = !isLoading && user;

	// Has valid button group (role is mapped and buttons exist)
	const hasButtons = buttons && Object.keys(buttons).length > 0;

	return (
		<header className="sticky top-0 z-50 w-full border-b border-border/40 bg-slate-100 dark:bg-slate-900">
			<div className="container mx-auto flex h-14 items-center justify-between px-4">
				{/* Left section - Logo */}
				<div className="flex items-center">
					<NavigationLogo />
				</div>

				{/* Center section - Navigation buttons (only shown when logged in with mapped role) */}
				{isLoggedIn && hasButtons && (
					<div className="flex-1 flex justify-start ml-8">
						<NavigationButtons buttons={buttons} />
					</div>
				)}

				{/* Spacer when no buttons */}
				{!(isLoggedIn && hasButtons) && <div className="flex-1" />}

				{/* Right section - Theme switch and user menu */}
				<div className="flex items-center gap-3">
					{/* Theme switch - always visible */}
					<ThemeSwitch />

					{/* Login button when not logged in */}
					{!isLoggedIn && (
						<Link
							href="/dang-nhap"
							className="inline-flex items-center rounded-md bg-secondary px-4 py-2 text-sm font-semibold text-secondary-foreground shadow-sm hover:bg-secondary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2 focus-visible:ring-offset-background transition-colors"
						>
							Đăng nhập
						</Link>
					)}

					{/* User menu (shown when logged in) */}
					{isLoggedIn && (
						<NavigationUserMenu user={user} minimal={!hasButtons} />
					)}
				</div>
			</div>
		</header>
	);
}

