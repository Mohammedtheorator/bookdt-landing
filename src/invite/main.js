// Draws the invite page (invite.html). The words and the choices live in
// invite.js; this file only turns them into elements. Text always goes in as
// text (textContent), never as HTML.
import { codeFromSearch, fetchInviter, joinBeta, platformFrom, pageFor } from './invite.js';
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

function copyBlock(copy) {
    const note = el('p', { class: 'note', role: 'status', 'aria-live': 'polite' });
    const button = el('button', {
        type: 'button',
        class: 'button secondary',
        onclick: async () => {
            try {
                await window.navigator.clipboard.writeText(copy.url);
                note.textContent = copy.done;
            } catch {
                // No clipboard (an old browser, or permission refused): show the
                // link so it can be copied by hand.
                note.replaceChildren(el('input', { class: 'link', type: 'text', readonly: '', value: copy.url, 'aria-label': 'Your invite link' }));
                note.querySelector('input').select();
            }
        },
    }, copy.label);
    return [button, note];
}

// Join the iPhone beta, as step 2: it copies the link first (joinBeta), then
// opens TestFlight. The href stays, so the link works without the script.
function joinBlock(page) {
    const note = el('p', { class: 'note', role: 'status', 'aria-live': 'polite' });
    const link = el('a', {
        class: 'button primary',
        href: page.beta.href,
        onclick: (event) => {
            event.preventDefault();
            track(EVENTS.testflightJoinClicked, { page: 'invite', location: 'steps' }, { leaving: true });
            joinBeta({
                url: page.copy.url,
                betaUrl: page.beta.href,
                clipboard: window.navigator.clipboard,
                navigate: (url) => window.location.assign(url),
                onCopied: () => { note.textContent = 'Link copied'; },
                wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
            });
        },
    }, page.beta.label);
    return [link, note];
}

function steps(page) {
    const body = (step) => {
        switch (step.action) {
            case 'copy': return [el('p', { class: 'steptext' }, step.text), ...copyBlock(page.copy)];
            case 'beta': return joinBlock(page);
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
        case 'beta':
            return el('div', { class: 'block' },
                el('a', {
                    class: 'button primary',
                    href: page.beta.href,
                    onclick: () => track(EVENTS.testflightJoinClicked, { page: 'invite', location: 'dead_link' }, { leaving: true }),
                }, page.beta.label),
                page.comeBack && el('p', { class: 'lead' }, page.comeBack));
        case 'steps':
            return page.steps && steps(page);
        case 'comeBack':
            return page.comeBack && el('p', { class: 'block small' }, page.comeBack);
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
