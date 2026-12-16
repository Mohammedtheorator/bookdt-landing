// The PostHog project for bookdt's traffic (project 739511, US cloud). The
// project token is public by design: PostHog's browser snippet ships it in
// every page, and it can only send events, never read them. Never put a
// personal API key (phx_) here.
//
// A build can point elsewhere with VITE_POSTHOG_TOKEN and VITE_POSTHOG_HOST,
// or turn analytics off with VITE_POSTHOG_TOKEN set to nothing.
const env = import.meta.env || {};

export const POSTHOG_TOKEN = env.VITE_POSTHOG_TOKEN ?? 'phc_odJs4K4hoQm7HUNKLFtPKKjjFcTAGCFqpe8M95WgeJwb';
export const POSTHOG_HOST = env.VITE_POSTHOG_HOST || 'https://us.i.posthog.com';
