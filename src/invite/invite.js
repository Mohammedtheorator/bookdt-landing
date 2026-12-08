// The invite page at https://bookdt.app/invite?code=CODE: what it says, kept
// apart from the DOM so test/invite.test.js can check every case.
//
// When bookdt is installed on an iPhone, iOS opens the app for this link before
// the page loads (public/.well-known/apple-app-site-association). So this page
// is for people who don't have the app yet. It names the inviter by handle only
// (invite_preview, migration 0042 in bookdt-app), never a photo or a name.

export const BETA_URL = 'https://testflight.apple.com/join/YnhysXkk';
export const SUPPORT_EMAIL = 'support@bookdt.app';
export const INVITE_URL = 'https://bookdt.app/invite?code=';

// Friend codes are 12 hex characters today (bookdt-app 0001). Anything with
// other characters can't be a code, so it never reaches the server.
const CODE = /^[A-Za-z0-9_-]{1,64}$/;

export function codeFromSearch(search) {
    const raw = new URLSearchParams(search || '').get('code');
    const code = (raw || '').trim();
    return CODE.test(code) ? code : null;
}

// The inviter's handle for a live link. 'dead' is the server's own answer (an
// unknown, reset or group code, or an inviter who can't be reached);
// 'unknown' means we couldn't ask, so the page shouldn't call the link dead.
export async function fetchInviter(code, { fetch, url, key, timeoutMs = 8000 }) {
    if (!code) return { status: 'dead' };
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const res = await fetch(`${url}/rest/v1/rpc/invite_preview`, {
            method: 'POST',
            headers: { apikey: key, 'Content-Type': 'application/json' },
            body: JSON.stringify({ _code: code }),
            signal: controller.signal,
        });
        if (!res.ok) return { status: 'unknown' };
        const handle = await res.json();
        if (typeof handle === 'string' && handle.length > 0) return { status: 'live', handle };
        return { status: 'dead' };
    } catch {
        return { status: 'unknown' };
    } finally {
        clearTimeout(timer);
    }
}

export function platformFrom(userAgent) {
    const ua = userAgent || '';
    if (/Android/i.test(ua)) return 'android';
    if (/iPhone|iPod/.test(ua)) return 'iphone';
    return 'other';
}

// The custom scheme: inside Safari a tap on a bookdt.app link stays in Safari,
// but bookdt:// opens the app when it is installed.
export function openAppUrl(code) {
    return `bookdt://invite?code=${encodeURIComponent(code)}`;
}

const ANDROID = {
    text: 'On Android? bookdt for Android is coming soon. Questions? Email',
    email: SUPPORT_EMAIL,
    href: `mailto:${SUPPORT_EMAIL}?subject=Android%20beta`,
};
const BETA = { label: 'Join the iPhone beta', href: BETA_URL };
const COME_BACK = 'After you install, come back and tap this link again.';
const DESKTOP = 'bookdt is on iPhone for now. Open this link on your phone.';
const DESKTOP_DEAD = 'bookdt is on iPhone for now.';

// Everything the page shows, for one answer on one kind of device. `order`
// lists the blocks below the title, top to bottom.
export function pageFor(result, platform, code) {
    if (result.status === 'checking') {
        return {
            kind: 'checking', handle: null, title: 'Checking your invite…', body: null,
            beta: null, comeBack: null, copy: null, openApp: null, desktop: null, android: null, order: [],
        };
    }

    if (result.status === 'dead') {
        return {
            kind: 'dead',
            handle: null,
            title: "This link doesn't work anymore",
            body: 'Ask your friend to send you their link again. You can still get bookdt and find time with your friends.',
            beta: BETA,
            comeBack: null,
            copy: null,
            openApp: null,
            desktop: platform === 'other' ? DESKTOP_DEAD : null,
            android: ANDROID,
            order: platform === 'android' ? ['android', 'beta'] : ['beta', ...(platform === 'other' ? ['desktop'] : []), 'android'],
        };
    }

    const handle = result.status === 'live' ? result.handle : null;
    return {
        kind: 'invite',
        handle,
        title: handle ? `@${handle} wants to make plans with you` : 'A friend wants to make plans with you',
        body: platform === 'android'
            ? "bookdt finds the times you're both free. It's on iPhone for now."
            : "bookdt finds the times you're both free. Open this link in the app and you'll be friends right away.",
        beta: BETA,
        comeBack: COME_BACK,
        copy: {
            label: 'Copy link',
            done: 'Copied. Paste it when you sign up.',
            url: INVITE_URL + code,
        },
        openApp: platform === 'iphone' ? { label: 'Already have bookdt? Open it', href: openAppUrl(code) } : null,
        desktop: platform === 'other' ? DESKTOP : null,
        android: ANDROID,
        order: platform === 'android'
            ? ['android', 'copy', 'beta']
            : platform === 'other'
                ? ['beta', 'desktop', 'copy', 'android']
                : ['beta', 'copy', 'openApp', 'android'],
    };
}
