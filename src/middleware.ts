import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * Middleware to add pathname header for navigation active state detection.
 * Route access checks are handled in server components using RouteGuard.
 */
export async function middleware(request: NextRequest) {
	const pathname = request.nextUrl.pathname;

	// Add pathname to headers for server components to access
	const response = NextResponse.next();
	response.headers.set('x-pathname', pathname);

	return response;
}

export const config = {
	// Match all routes except static files
	// Include both page routes and API routes since protection is configurable per route
	matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};

