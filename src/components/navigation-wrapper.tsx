'use client';

import * as React from 'react';
import { NavigationLogo } from './navigation-logo';
import { NavigationButtons } from './navigation-buttons';
import { NavigationUserMenu, type UserData } from './navigation-user-menu';
import { ThemeSwitch } from './theme-switch';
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

/**
 * Navigation wrapper component - Client rendered.
 * Automatically determines button group based on logged-in user's role.
 * 
 * Behavior:
 * - Not logged in: Only logo shown
 * - Logged in with mapped role: Logo + buttons + full user menu
 * - Logged in with unmapped role: Logo + minimal user menu (profile + logout)
 */
export function NavigationWrapper() {
	const [user, setUser] = React.useState<UserData | null>(null);
	const [isLoading, setIsLoading] = React.useState(true);
	const [buttons, setButtons] = React.useState<NavigationButtonGroup | undefined>(undefined);

	// Fetch user data on mount and determine button group
	React.useEffect(() => {
		async function fetchUser() {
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
					}
				}
			} catch {
				// Silently fail - user is not authenticated
			} finally {
				setIsLoading(false);
			}
		}
		fetchUser();
	}, []);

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

					{/* User menu (shown when logged in) */}
					{isLoggedIn && (
						<NavigationUserMenu user={user} minimal={!hasButtons} />
					)}
				</div>
			</div>
		</header>
	);
}

