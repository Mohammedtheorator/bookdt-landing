// The invite page at https://bookdt.app/invite?code=CODE: what it says, kept
// apart from the DOM so test/invite.test.js can check every case.
//
// When bookdt is installed on an iPhone, iOS opens the app for this link before
// the page loads (public/.well-known/apple-app-site-association). So this page
// is for people who don't have the app yet. It names the inviter by handle only
// (invite_preview, migration 0042 in bookdt-app), never a photo or a name.

export const APP_STORE_URL = 'https://apps.apple.com/app/bookdt/id6831267885';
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
    href: `mailto:${SUPPORT_EMAIL}?subject=bookdt%20for%20Android`,
};
const APP = { label: 'Get the iPhone app', href: APP_STORE_URL };
// Step 2 names the app's own button (bookdt-app src/app/(app)/onboarding/invite.tsx),
// on the first setup step after sign-in.
const PASTE_STEP = 'Open bookdt, sign in, and tap Paste';
// One motion: the Get button copies the invite and opens the App Store, and the
// app's first setup step pastes it. There is no Copy button unless that copy
// fails (getApp).
const STEPS = [
    { action: 'app', note: 'This copies your invite for you.' },
    { action: 'paste', text: PASTE_STEP },
];
// How long "Link copied" shows before the App Store opens, and how long a copy
// may take before Get stops waiting for it.
const COPIED_MS = 700;
const COPY_TIMEOUT_MS = 1500;
const DESKTOP = 'bookdt is on iPhone for now. Open this link on your phone.';
const DESKTOP_DEAD = 'bookdt is on iPhone for now.';

// Everything the page shows, for one answer on one kind of device. `order`
// lists the blocks below the title, top to bottom.
export function pageFor(result, platform, code) {
    if (result.status === 'checking') {
        return {
            kind: 'checking', handle: null, title: 'Checking your invite…', body: null,
            app: null, copy: null, steps: null, openApp: null, desktop: null, android: null, order: [],
        };
    }

    if (result.status === 'dead') {
        return {
            kind: 'dead',
            handle: null,
            title: "This link doesn't work anymore",
            body: 'Ask your friend to send you their link again. You can still get bookdt and find time with your friends.',
            app: APP,
            copy: null,
            steps: null,
            openApp: null,
            desktop: platform === 'other' ? DESKTOP_DEAD : null,
            android: ANDROID,
            order: platform === 'android' ? ['android', 'app'] : ['app', ...(platform === 'other' ? ['desktop'] : []), 'android'],
        };
    }

    const handle = result.status === 'live' ? result.handle : null;
    return {
        kind: 'invite',
        handle,
        title: handle ? `@${handle} wants to make plans with you` : 'A friend wants to make plans with you',
        body: platform === 'android'
            ? "bookdt finds the times you're both free. It's on iPhone for now."
            : "bookdt finds the times you're both free.",
        app: APP,
        // Shown only when the Get button couldn't copy the link itself.
        copy: {
            help: "We couldn't copy your invite. Copy it here, then tap Get the iPhone app again.",
            label: 'Copy link',
            done: 'Link copied',
            url: INVITE_URL + code,
        },
        steps: STEPS,
        openApp: platform === 'iphone' ? { label: 'Already have bookdt? Open it', href: openAppUrl(code) } : null,
        desktop: platform === 'other' ? DESKTOP : null,
        android: ANDROID,
        order: platform === 'android'
            ? ['android', 'steps']
            : platform === 'other'
                ? ['steps', 'desktop', 'android']
                : ['steps', 'openApp', 'android'],
    };
}

// The Get button: copy the invite link inside the tap (iOS allows a
// clipboard write only during one), say "Link copied", then open the App Store.
// The app can only be told who invited someone by that copy, so one that fails
// or never answers keeps them here and shows the link to copy by hand
// (onCopyFailed). The next tap (`tried`) opens the App Store whatever happens,
// so nobody is ever stuck. Returns whether the link was copied.
export async function getApp({ url, storeUrl, clipboard, navigate, onCopied, onCopyFailed, wait, tried = false, copyTimeoutMs = COPY_TIMEOUT_MS }) {
    if (tried) {
        navigate(storeUrl);
        return false;
    }
    let copied = false;
    if (clipboard && typeof clipboard.writeText === 'function') {
        let timer;
        try {
            copied = await Promise.race([
                clipboard.writeText(url).then(() => true),
                new Promise((resolve) => { timer = setTimeout(() => resolve(false), copyTimeoutMs); }),
            ]);
        } catch {
            copied = false;
        } finally {
            clearTimeout(timer);
        }
    }
    if (!copied) {
        onCopyFailed();
        return false;
    }
    onCopied();
    await wait(COPIED_MS);
    navigate(storeUrl);
    return true;
}
