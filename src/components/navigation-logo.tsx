import Link from 'next/link';

/**
 * Navigation logo component - Server rendered.
 * Displays "CNPM-DKHP" with distinct colors for each part.
 */
export function NavigationLogo() {
	return (
		<Link
			href="/trang-chu"
			className="flex items-center text-xl font-bold tracking-tight hover:opacity-80 transition-opacity"
		>
			<span style={{ color: 'oklch(0.45 0.15 250)' }}>CNPM</span>
			<span style={{ color: 'oklch(0.55 0.02 250)' }}>-</span>
			<span style={{ color: 'oklch(0.50 0.18 200)' }}>DKHP</span>
		</Link>
	);
}

