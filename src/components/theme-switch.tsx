'use client';

import * as React from 'react';
import { useTheme } from 'next-themes';
import { Sun, Moon } from 'lucide-react';

/**
 * Theme switch component - Client rendered.
 * Toggle switch with sun (light) and moon (dark) icons.
 * Sun on left = light theme, Moon on right = dark theme.
 */
export function ThemeSwitch() {
	const { theme, setTheme } = useTheme();
	const [mounted, setMounted] = React.useState(false);

	// Avoid hydration mismatch
	React.useEffect(() => {
		setMounted(true);
	}, []);

	// Render placeholder during SSR to avoid hydration mismatch
	if (!mounted) {
		return (
			<div className="flex items-center gap-1 rounded-full bg-slate-200 dark:bg-slate-800 p-1 w-[72px] h-8">
				<div className="w-6 h-6" />
				<div className="w-6 h-6" />
			</div>
		);
	}

	// Check if current theme is light (default to light if system)
	const isLight = theme === 'light';
	const isDark = theme === 'dark';

	return (
		<div
			className="relative flex items-center gap-1 rounded-full bg-slate-200 dark:bg-slate-800 p-1"
			role="group"
			aria-label="Theme switch"
		>
			{/* Sliding highlight behind active button */}
			<div
				className={`
					absolute left-1 top-1 h-6 w-6 rounded-full transition-all duration-200 ease-out
					${isLight
						? 'bg-amber-400 translate-x-0'
						: 'bg-indigo-500 translate-x-7'
					}
				`}
				aria-hidden="true"
			/>

			{/* Sun icon (light theme) - click to activate light */}
			<button
				type="button"
				onClick={() => setTheme('light')}
				className={`
					relative z-10 flex items-center justify-center w-6 h-6 rounded-full transition-colors duration-200 cursor-pointer
					${isLight 
						? 'text-amber-900' 
						: 'text-slate-500 hover:text-amber-500'
					}
				`}
				aria-label="Switch to light theme"
				title="Light theme"
			>
				<Sun className="size-4" />
			</button>

			{/* Moon icon (dark theme) - click to activate dark */}
			<button
				type="button"
				onClick={() => setTheme('dark')}
				className={`
					relative z-10 flex items-center justify-center w-6 h-6 rounded-full transition-colors duration-200 cursor-pointer
					${isDark 
						? 'text-indigo-100' 
						: 'text-slate-500 hover:text-indigo-400'
					}
				`}
				aria-label="Switch to dark theme"
				title="Dark theme"
			>
				<Moon className="size-4" />
			</button>
		</div>
	);
}

