// PostHog for bookdt.app: one init per page, from src/main.jsx (landing) and
// src/invite/main.js (the invite page).
//
// Pageviews and page leaves only, plus the key events in events.js. No
// session recording, no surveys, no person profiles (nobody signs in here).
import posthog from 'posthog-js';

import { POSTHOG_HOST, POSTHOG_TOKEN } from './config.js';
import { BRAND, envFor, prepareEvent } from './events.js';

export { EVENTS } from './events.js';

let started = false;

export function startAnalytics() {
    if (started || !POSTHOG_TOKEN || typeof window === 'undefined') return;
    started = true;
    const env = envFor(window.location.hostname);
    posthog.init(POSTHOG_TOKEN, {
        api_host: POSTHOG_HOST,
        defaults: '2026-08-30',
        person_profiles: 'identified_only',
        disable_session_recording: true,
        disable_surveys: true,
        before_send: (event) => prepareEvent(event, env),
    });
    posthog.register({ brand: BRAND, env });
}

// For a tap that leaves the page (the App Store): sent at once, by beacon, so
// the navigation can't drop it.
export function track(event, properties, { leaving = false } = {}) {
    if (!started) return;
    posthog.capture(event, properties, leaving ? { transport: 'sendBeacon', send_instantly: true } : undefined);
}
