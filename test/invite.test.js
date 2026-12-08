// The invite page's logic (src/invite/invite.js): which code a URL carries,
// what invite_preview's answer means, and what the page says for each case.
// Run with `npm test` (node's own test runner, no extra packages).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import {
    codeFromSearch,
    fetchInviter,
    platformFrom,
    pageFor,
    openAppUrl,
    BETA_URL,
    SUPPORT_EMAIL,
} from '../src/invite/invite.js';

const URL_ = 'https://example.supabase.co';
const KEY = 'sb_publishable_test';

// ── The code in the URL ─────────────────────────────────────────────────────

test('reads the code from ?code=', () => {
    assert.equal(codeFromSearch('?code=3f9a1c0b7d2e'), '3f9a1c0b7d2e');
    assert.equal(codeFromSearch('?utm_source=x&code=3f9a1c0b7d2e'), '3f9a1c0b7d2e');
    assert.equal(codeFromSearch('code=abc'), 'abc');
    assert.equal(codeFromSearch('?code=%20abc%20'), 'abc');
});

test('no code, an empty code, or one that is not a code reads as none', () => {
    assert.equal(codeFromSearch(''), null);
    assert.equal(codeFromSearch('?'), null);
    assert.equal(codeFromSearch('?code='), null);
    assert.equal(codeFromSearch('?other=abc'), null);
    assert.equal(codeFromSearch('?code=abc/def'), null);
    assert.equal(codeFromSearch('?code=%3Cscript%3E'), null);
    assert.equal(codeFromSearch('?code=' + 'a'.repeat(65)), null);
});

// ── Asking the server who the link is from ──────────────────────────────────

function fakeFetch(respond) {
    const calls = [];
    const fn = async (url, init) => {
        calls.push({ url, init });
        return respond(url, init);
    };
    fn.calls = calls;
    return fn;
}

const ok = (body) => ({ ok: true, status: 200, json: async () => body });

test('calls invite_preview with the publishable key only, and the code', async () => {
    const fetch = fakeFetch(() => ok('mohammed'));
    await fetchInviter('3f9a1c0b7d2e', { fetch, url: URL_, key: KEY });
    assert.equal(fetch.calls.length, 1);
    const { url, init } = fetch.calls[0];
    assert.equal(url, 'https://example.supabase.co/rest/v1/rpc/invite_preview');
    assert.equal(init.method, 'POST');
    assert.equal(init.headers.apikey, KEY);
    assert.equal(init.headers['Content-Type'], 'application/json');
    // A publishable key is never sent as a bearer token.
    assert.equal(init.headers.Authorization, undefined);
    assert.deepEqual(JSON.parse(init.body), { _code: '3f9a1c0b7d2e' });
});

test('a handle means a live link', async () => {
    const fetch = fakeFetch(() => ok('mohammed'));
    assert.deepEqual(await fetchInviter('abc', { fetch, url: URL_, key: KEY }), {
        status: 'live',
        handle: 'mohammed',
    });
});

test('null means a dead link', async () => {
    const fetch = fakeFetch(() => ok(null));
    assert.deepEqual(await fetchInviter('abc', { fetch, url: URL_, key: KEY }), { status: 'dead' });
});

test('an empty or odd answer also reads as dead, never as a handle', async () => {
    for (const body of ['', 42, { username: 'x' }, ['x']]) {
        const fetch = fakeFetch(() => ok(body));
        assert.deepEqual(await fetchInviter('abc', { fetch, url: URL_, key: KEY }), { status: 'dead' }, JSON.stringify(body));
    }
});

test('no code means dead, with no call', async () => {
    const fetch = fakeFetch(() => ok('mohammed'));
    assert.deepEqual(await fetchInviter(null, { fetch, url: URL_, key: KEY }), { status: 'dead' });
    assert.equal(fetch.calls.length, 0);
});

test('a server error or no network reads as unknown, not dead', async () => {
    const failing = fakeFetch(() => ({ ok: false, status: 503, json: async () => ({}) }));
    assert.deepEqual(await fetchInviter('abc', { fetch: failing, url: URL_, key: KEY }), { status: 'unknown' });
    const offline = fakeFetch(() => {
        throw new TypeError('Failed to fetch');
    });
    assert.deepEqual(await fetchInviter('abc', { fetch: offline, url: URL_, key: KEY }), { status: 'unknown' });
});

test('gives up after the timeout and reads as unknown', { timeout: 2000 }, async () => {
    const hanging = fakeFetch((url, init) => new Promise((_, reject) => {
        init.signal.addEventListener('abort', () => reject(new Error('aborted')));
    }));
    const result = await fetchInviter('abc', { fetch: hanging, url: URL_, key: KEY, timeoutMs: 20 });
    assert.deepEqual(result, { status: 'unknown' });
});

// ── Which phone ─────────────────────────────────────────────────────────────

test('tells iPhone, Android and everything else apart', () => {
    assert.equal(platformFrom('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15'), 'iphone');
    assert.equal(platformFrom('Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/131.0 Mobile'), 'android');
    assert.equal(platformFrom('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15'), 'other');
    assert.equal(platformFrom(''), 'other');
    assert.equal(platformFrom(undefined), 'other');
});

// ── What the page says ──────────────────────────────────────────────────────

function allText(page) {
    const out = [];
    const walk = (v) => {
        if (typeof v === 'string') out.push(v);
        else if (Array.isArray(v)) v.forEach(walk);
        else if (v && typeof v === 'object') Object.values(v).forEach(walk);
    };
    walk(page);
    return out.join('\n');
}

const CODE = '3f9a1c0b7d2e';

test('a live link names the inviter by handle only', () => {
    const page = pageFor({ status: 'live', handle: 'mohammed' }, 'iphone', CODE);
    assert.equal(page.kind, 'invite');
    assert.match(page.title, /^@mohammed /);
    assert.equal(page.handle, 'mohammed');
});

test('a live link offers the beta, the come back line, and the support address', () => {
    const page = pageFor({ status: 'live', handle: 'mohammed' }, 'iphone', CODE);
    assert.deepEqual(page.beta, { label: 'Join the iPhone beta', href: BETA_URL });
    assert.equal(BETA_URL, 'https://testflight.apple.com/join/YnhysXkk');
    assert.equal(page.comeBack, 'After you install, come back and tap this link again.');
    assert.match(page.android.text, /Android/);
    assert.match(page.android.text, /coming soon/);
    assert.equal(page.android.email, SUPPORT_EMAIL);
    assert.equal(SUPPORT_EMAIL, 'support@bookdt.app');
    assert.equal(page.android.href, 'mailto:support@bookdt.app?subject=Android%20beta');
});

test('a live link can be copied and opened in the app', () => {
    const page = pageFor({ status: 'live', handle: 'mohammed' }, 'iphone', CODE);
    assert.equal(page.copy.url, 'https://bookdt.app/invite?code=' + CODE);
    assert.equal(page.openApp.href, 'bookdt://invite?code=' + CODE);
});

test('the open-in-app link escapes the code', () => {
    assert.equal(openAppUrl('a b'), 'bookdt://invite?code=a%20b');
});

test('on Android the coming soon line comes first and there is no Open it', () => {
    const page = pageFor({ status: 'live', handle: 'mohammed' }, 'android', CODE);
    assert.equal(page.order[0], 'android');
    assert.equal(page.openApp, null);
    const iphone = pageFor({ status: 'live', handle: 'mohammed' }, 'iphone', CODE);
    assert.equal(iphone.order[0], 'beta');
    assert.ok(!iphone.order.includes('desktop'));
});

test('on Android the page never says to open the link in the app', () => {
    const page = pageFor({ status: 'live', handle: 'mohammed' }, 'android', CODE);
    assert.doesNotMatch(page.body, /in the app/);
    assert.match(page.body, /iPhone for now/);
});

test('on a computer the page says to open the link on a phone', () => {
    const page = pageFor({ status: 'live', handle: 'mohammed' }, 'other', CODE);
    assert.ok(page.order.includes('desktop'));
    assert.match(page.desktop, /on your phone/);
    assert.equal(page.openApp, null);
});

test('a dead link says so kindly, names nobody, and still offers the beta', () => {
    const page = pageFor({ status: 'dead' }, 'iphone', CODE);
    assert.equal(page.kind, 'dead');
    assert.equal(page.title, "This link doesn't work anymore");
    assert.equal(page.handle, null);
    assert.ok(!allText(page).includes('@'.concat('mohammed')));
    assert.equal(page.beta.href, BETA_URL);
    assert.equal(page.copy, null);
    assert.equal(page.openApp, null);
    assert.equal(page.comeBack, null);
});

test('a dead link on a computer never asks to open this link', () => {
    const page = pageFor({ status: 'dead' }, 'other', CODE);
    assert.equal(page.desktop, 'bookdt is on iPhone for now.');
    assert.ok(page.order.includes('desktop'));
});

test('when the server cannot be reached the page still works, naming nobody', () => {
    const page = pageFor({ status: 'unknown' }, 'iphone', CODE);
    assert.equal(page.kind, 'invite');
    assert.equal(page.handle, null);
    assert.match(page.title, /^A friend /);
    assert.equal(page.beta.href, BETA_URL);
    assert.equal(page.comeBack, 'After you install, come back and tap this link again.');
    assert.equal(page.copy.url, 'https://bookdt.app/invite?code=' + CODE);
});

test('while checking, the page names nobody yet', () => {
    const page = pageFor({ status: 'checking' }, 'iphone', CODE);
    assert.equal(page.kind, 'checking');
    assert.equal(page.handle, null);
});

// ── Copy rules (bookdt-app CLAUDE.md, "Voice and copy") ────────────────────

const BANNED = [/\bmeetings?\b/i, /\battendees?\b/i, /\borgani[sz]ers?\b/i, /\binvitations?\b/i, /\bbooked\b/i,
    /\bschedul(e|es|ed|ing)\b/i, /\bhang\b/i];

test('no banned words or em dashes on any version of the page', () => {
    for (const result of [{ status: 'live', handle: 'mohammed' }, { status: 'dead' }, { status: 'unknown' }, { status: 'checking' }]) {
        for (const platform of ['iphone', 'android', 'other']) {
            const text = allText(pageFor(result, platform, CODE));
            for (const word of BANNED) assert.doesNotMatch(text, word, `${result.status} ${platform}`);
            assert.ok(!text.includes('—'), `em dash in ${result.status} ${platform}`);
        }
    }
});

test('the page code never writes HTML from text', () => {
    for (const file of readdirSync(new URL('../src/invite/', import.meta.url))) {
        const source = readFileSync(new URL('../src/invite/' + file, import.meta.url), 'utf8');
        assert.doesNotMatch(source, /innerHTML|outerHTML|insertAdjacentHTML|document\.write/, file);
    }
});
