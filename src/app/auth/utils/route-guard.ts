import { cookies, headers } from 'next/headers';
import { notFound } from 'next/navigation';

import { getRouteAccessController } from '../container';

/**
 * RouteGuard utility for server components.
 * Checks route access permissions and calls notFound() if access is denied.
 * 
 * @param pathname - The pathname to check (usually from request or params)
 * @throws Calls notFound() if access is denied (returns 404)
 * @returns void - If access is allowed, function completes normally
 * 
 * @example
 * ```tsx
 * // In a page.tsx or layout.tsx
 * import { checkRouteAccess } from '@/app/auth/utils/route-guard';
 * 
 * export default async function Page() {
 *   await checkRouteAccess('/dang-ky-hoc-phan');
 *   // ... rest of page
 * }
 * ```
 */
export async function checkRouteAccess(pathname: string): Promise<void> {
	const cookieStore = await cookies();
	const accessToken = cookieStore.get('access_token')?.value;

	const routeAccessController = getRouteAccessController();
	const accessResult = await routeAccessController.checkAccess(pathname, accessToken);

	// If access is denied, return 404 (as per requirement)
	if (!accessResult.allowed) {
		notFound();
	}
}

/**
 * Convenience function to check route access using the current request pathname.
 * Automatically extracts pathname from the x-pathname header set by middleware.
 * 
 * @throws Calls notFound() if access is denied (returns 404)
 * @returns void - If access is allowed, function completes normally
 * 
 * @example
 * ```tsx
 * // In a page.tsx or layout.tsx
 * import { checkCurrentRouteAccess } from '@/app/auth/utils/route-guard';
 * 
 * export default async function Page() {
 *   await checkCurrentRouteAccess();
 *   // ... rest of page
 * }
 * ```
 */
export async function checkCurrentRouteAccess(): Promise<void> {
	const headersList = await headers();
	const pathname = headersList.get('x-pathname') || '/';
	await checkRouteAccess(pathname);
}

