// What the site sends to PostHog, kept apart from posthog-js so
// test/analytics.test.js can check it in Node.
//
// Every event carries brand: 'bookdt' (one PostHog project holds several
// brands, and the weekly review filters on it) and env: 'production' only on
// bookdt.app itself, so local runs never count.

export const BRAND = 'bookdt';

// Key events: the names agent-hq's brand record lists under key_events.
export const EVENTS = {
    // A tap on any Get the app button, which opens the App Store: landing (nav, hero, footer)
    // or the invite page. Properties: page, location.
    appStoreClicked: 'app_store_clicked',
    // The invite page answered. Properties: invite_status (live, dead,
    // unknown) and platform (iphone, android, other). Never the code or the
    // inviter's handle.
    invitePageViewed: 'invite_page_viewed',
};

export function envFor(hostname) {
    return hostname === 'bookdt.app' ? 'production' : 'development';
}

// The invite code is the link: anyone holding it becomes the inviter's
// friend. It never leaves the page (invite.html sends no referrer), so no
// event may carry it either: not $current_url, not an autocaptured
// bookdt://invite?code= href, not anywhere. Every string in the event loses
// the value after code=.
const CODE_VALUE = /([?&]code=)[^&#"'\s]*/gi;

export function scrubString(value) {
    return value.replace(CODE_VALUE, '$1');
}

function scrub(value) {
    if (typeof value === 'string') return scrubString(value);
    if (Array.isArray(value)) return value.map(scrub);
    if (value && typeof value === 'object' && !(value instanceof Date)) {
        const out = {};
        for (const [key, v] of Object.entries(value)) out[key] = scrub(v);
        return out;
    }
    return value;
}

// posthog-js before_send: scrub what the event says (its properties and
// person properties; the rest, such as uuid and timestamp, stays exactly as
// the SDK made it), then stamp the brand, so even an event sent before
// register() runs carries it.
export function prepareEvent(event, env) {
    if (!event) return event;
    const out = { ...event };
    for (const key of ['properties', '$set', '$set_once']) {
        if (event[key]) out[key] = scrub(event[key]);
    }
    out.properties = { ...(out.properties || {}), brand: BRAND, env };
    return out;
}
