'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { NavigationButtonGroup } from '@/configs/navigation-config';

interface NavigationButtonsProps {
	buttons: NavigationButtonGroup;
}

/**
 * Navigation buttons component - Client rendered for active state detection.
 * Displays a group of navigation buttons with active state styling.
 */
/**
 * Extract the first segment from a pathname.
 * Example: "/dang-ky-hoc-phan/something" -> "dang-ky-hoc-phan"
 */
function getFirstSegment(path: string): string {
	// Remove leading slash and get the first segment
	const segments = path.split('/').filter(Boolean);
	return segments[0] || '';
}

export function NavigationButtons({ buttons }: NavigationButtonsProps) {
	const pathname = usePathname();
	const entries = Object.entries(buttons);

	return (
		<nav className="flex items-center gap-1">
			{entries.map(([name, route]) => {
				const pathnameFirstSegment = getFirstSegment(pathname);
				const routeFirstSegment = getFirstSegment(route);
				const isActive = pathnameFirstSegment === routeFirstSegment;

				return (
					<Link
						key={route}
						href={route}
						className={`
							group relative px-4 py-2 text-sm font-medium transition-all duration-200
							hover:bg-primary/10 rounded-md
							${isActive 
								? 'text-primary' 
								: 'text-slate-700 dark:text-slate-300 hover:text-primary'
							}
						`}
						aria-current={isActive ? 'page' : undefined}
						onClick={isActive ? (e) => e.preventDefault() : undefined}
					>
						<span className="relative z-10">{name}</span>
						{/* Underline - visible on hover or when active */}
						<span
							className={`
								absolute bottom-1 left-4 right-4 h-0.5 bg-current
								transition-all duration-200 origin-center
								${isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'}
							`}
						/>
					</Link>
				);
			})}
		</nav>
	);
}

