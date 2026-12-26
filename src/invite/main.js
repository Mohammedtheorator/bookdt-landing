// Draws the invite page (invite.html). The words and the choices live in
// invite.js; this file only turns them into elements. Text always goes in as
// text (textContent), never as HTML.
import { codeFromSearch, fetchInviter, getApp, platformFrom, pageFor } from './invite.js';
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from './config.js';
import { EVENTS, startAnalytics, track } from '../analytics/index.js';

// Analytics never sees the code: events.js scrubs it from every event.
startAnalytics();

const root = document.getElementById('invite');
const code = codeFromSearch(window.location.search);
const platform = platformFrom(window.navigator.userAgent);

function el(tag, attrs, ...children) {
    const node = document.createElement(tag);
    for (const [name, value] of Object.entries(attrs || {})) {
        if (value === null || value === undefined) continue;
        if (name.startsWith('on')) node.addEventListener(name.slice(2), value);
        else node.setAttribute(name, value);
    }
    for (const child of children) {
        if (child === null || child === undefined || child === false) continue;
        node.append(typeof child === 'string' ? document.createTextNode(child) : child);
    }
    return node;
}

// The link to copy by hand, for when the Get button couldn't copy it.
function copyFallback(copy) {
    const field = el('input', { class: 'link', type: 'text', readonly: '', value: copy.url, 'aria-label': 'Your invite link' });
    const note = el('p', { class: 'note', role: 'status', 'aria-live': 'polite' });
    const button = el('button', {
        type: 'button',
        class: 'button secondary',
        onclick: async () => {
            // Selected either way, so it can be copied by hand too.
            field.select();
            try {
                await window.navigator.clipboard.writeText(copy.url);
                note.textContent = copy.done;
            } catch {
                note.textContent = '';
            }
        },
    }, copy.label);
    return [el('p', { class: 'fallbacktext' }, copy.help), field, button, note];
}

// Get the iPhone app, as step 1: it copies the link first (getApp), then
// opens the App Store. The href stays, so the link works without the script.
function appBlock(page, step) {
    const note = el('p', { class: 'note', role: 'status', 'aria-live': 'polite' }, step.note);
    const fallback = el('div', { class: 'fallback', role: 'status', 'aria-live': 'polite' });
    let tried = false;
    const link = el('a', {
        class: 'button primary',
        href: page.app.href,
        onclick: (event) => {
            event.preventDefault();
            track(EVENTS.appStoreClicked, { page: 'invite', location: 'steps' }, { leaving: true });
            getApp({
                url: page.copy.url,
                storeUrl: page.app.href,
                clipboard: window.navigator.clipboard,
                navigate: (url) => window.location.assign(url),
                onCopied: () => {
                    note.textContent = 'Link copied';
                    note.classList.add('strong');
                },
                onCopyFailed: () => {
                    tried = true;
                    note.remove();
                    fallback.replaceChildren(...copyFallback(page.copy));
                },
                tried,
                wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
            });
        },
    }, page.app.label);
    return [link, note, fallback];
}

function steps(page) {
    const body = (step) => {
        switch (step.action) {
            case 'app': return appBlock(page, step);
            default: return [el('p', { class: 'steptext' }, step.text)];
        }
    };
    return el('ol', { class: 'steps', role: 'list' },
        ...page.steps.map((step, i) => el('li', { class: 'step' },
            el('span', { class: 'num' }, String(i + 1)),
            el('div', { class: 'stepbody' }, ...body(step)))));
}

function block(page, name) {
    switch (name) {
        case 'app':
            return el('div', { class: 'block' },
                el('a', {
                    class: 'button primary',
                    href: page.app.href,
                    onclick: () => track(EVENTS.appStoreClicked, { page: 'invite', location: 'dead_link' }, { leaving: true }),
                }, page.app.label));
        case 'steps':
            return page.steps && steps(page);
        case 'openApp':
            return page.openApp && el('div', { class: 'block' },
                el('a', { class: 'textlink', href: page.openApp.href }, page.openApp.label));
        case 'desktop':
            return page.desktop && el('p', { class: 'block desktop' }, page.desktop);
        case 'android':
            return el('p', { class: 'block small' },
                page.android.text + ' ',
                el('a', { class: 'textlink', href: page.android.href }, page.android.email));
        default:
            return null;
    }
}

function render(page) {
    const children = [
        el('h1', { class: page.kind === 'checking' ? 'title quiet' : 'title' }, page.title),
        page.body && el('p', { class: 'body' }, page.body),
        ...page.order.map((name) => block(page, name)),
    ];
    root.replaceChildren(...children.filter(Boolean));
    root.setAttribute('aria-busy', page.kind === 'checking' ? 'true' : 'false');
    if (page.kind === 'dead') document.title = 'bookdt';
}

// invite_page_viewed: which answer the page showed, and on what kind of
// device. Never the handle or the code.
const viewed = (status) => track(EVENTS.invitePageViewed, { invite_status: status, platform });

render(pageFor({ status: code ? 'checking' : 'dead' }, platform, code));
if (code) {
    fetchInviter(code, { fetch: window.fetch.bind(window), url: SUPABASE_URL, key: SUPABASE_PUBLISHABLE_KEY })
        .then((result) => {
            render(pageFor(result, platform, code));
            viewed(result.status);
        });
} else {
    viewed('dead');
}
