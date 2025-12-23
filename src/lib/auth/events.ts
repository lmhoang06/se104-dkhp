/**
 * Constants for authentication-related custom events.
 * Used to communicate auth state changes between components without full page reloads.
 */
export const AUTH_EVENTS = {
	LOGIN: 'auth:login',
	LOGOUT: 'auth:logout',
} as const;

/**
 * Dispatches an auth event to the window object.
 * @param eventName - The name of the auth event to dispatch
 */
export function dispatchAuthEvent(eventName: typeof AUTH_EVENTS[keyof typeof AUTH_EVENTS]) {
	if (typeof window === 'undefined') return;
	
	const event = new CustomEvent(eventName);
	window.dispatchEvent(event);
}

