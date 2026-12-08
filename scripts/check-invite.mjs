#!/usr/bin/env node
// Checks the invite page that https://bookdt.app/invite?code=CODE serves.
//
//   node scripts/check-invite.mjs          checks invite.html and public/
//   node scripts/check-invite.mjs --dist   checks the built site in dist/
//
// GitHub Pages serves /invite from invite.html with a 200 and no redirect. A
// folder (invite/index.html) would answer /invite with a 301 to /invite/, so
// the built site must have dist/invite.html and no dist/invite/ folder.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = process.argv.includes('--dist');
const base = dist ? join(root, 'dist') : root;
const assets = dist ? join(root, 'dist') : join(root, 'public');
const problems = [];
const fail = (msg) => problems.push(msg);

const htmlPath = join(base, 'invite.html');
if (!existsSync(htmlPath)) {
    fail(`${htmlPath} is missing`);
} else {
    const html = readFileSync(htmlPath, 'utf8');

    if (dist && existsSync(join(base, 'invite')) && statSync(join(base, 'invite')).isDirectory()) {
        fail('dist/invite/ is a folder: GitHub Pages would answer /invite with a 301');
    }

    const meta = (attr, name) => {
        const re = new RegExp(`<meta\\s+${attr}="${name}"\\s+content="([^"]*)"`, 'i');
        const m = html.match(re);
        return m ? m[1] : null;
    };

    // Link previews (Messages, WhatsApp): static tags, never the inviter's handle.
    const required = {
        'og:title': meta('property', 'og:title'),
        'og:description': meta('property', 'og:description'),
        'og:image': meta('property', 'og:image'),
        'og:image:width': meta('property', 'og:image:width'),
        'og:image:height': meta('property', 'og:image:height'),
        'og:image:alt': meta('property', 'og:image:alt'),
        'og:url': meta('property', 'og:url'),
        'og:type': meta('property', 'og:type'),
        'og:site_name': meta('property', 'og:site_name'),
        'twitter:card': meta('name', 'twitter:card'),
        description: meta('name', 'description'),
    };
    for (const [name, value] of Object.entries(required)) {
        if (!value) fail(`invite.html has no ${name}`);
    }
    if (!/<title>[^<]+<\/title>/.test(html)) fail('invite.html has no <title>');
    if (required['twitter:card'] && required['twitter:card'] !== 'summary_large_image') {
        fail('twitter:card should be summary_large_image');
    }
    if (required['og:url'] && required['og:url'] !== 'https://bookdt.app/invite') {
        fail('og:url should be https://bookdt.app/invite (never a code)');
    }

    // The preview image: absolute, on bookdt.app, a PNG in the site, at the size the tags say.
    const image = required['og:image'];
    if (image) {
        const m = image.match(/^https:\/\/bookdt\.app\/([A-Za-z0-9._-]+\.png)$/);
        if (!m) {
            fail(`og:image should be an absolute https://bookdt.app/*.png URL, not ${image}`);
        } else {
            const file = join(assets, m[1]);
            if (!existsSync(file)) {
                fail(`og:image ${m[1]} is not in ${dist ? 'dist' : 'public'}/`);
            } else {
                const png = readFileSync(file);
                const isPng = png.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
                if (!isPng) fail(`${m[1]} is not a PNG`);
                const width = png.readUInt32BE(16);
                const height = png.readUInt32BE(20);
                if (String(width) !== required['og:image:width'] || String(height) !== required['og:image:height']) {
                    fail(`${m[1]} is ${width}x${height}, but the tags say ${required['og:image:width']}x${required['og:image:height']}`);
                }
                if (width !== 1200 || height !== 630) fail(`${m[1]} should be 1200x630, not ${width}x${height}`);
                if (png.length > 1024 * 1024) fail(`${m[1]} is over 1 MB`);
            }
        }
    }

    // The code in the address never leaves the page: no referrer, no indexing.
    if (meta('name', 'referrer') !== 'no-referrer') fail('invite.html needs <meta name="referrer" content="no-referrer">');
    if (!/noindex/.test(meta('name', 'robots') || '')) fail('invite.html needs <meta name="robots" content="noindex">');

    // Copy rules, on every word in the file (head tags included).
    const text = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '');
    const banned = [/\bmeetings?\b/i, /\battendees?\b/i, /\borgani[sz]ers?\b/i, /\binvitations?\b/i, /\bbooked\b/i,
        /\bschedul(e|es|ed|ing)\b/i, /\bhang\b/i];
    for (const word of banned) if (word.test(text)) fail(`invite.html uses a banned word: ${word}`);
    if (html.includes('—')) fail('invite.html has an em dash');

    // The built page loads its script from the site.
    if (dist && !/<script type="module"[^>]+src="\.?\/assets\/[^"]+\.js"/.test(html)) {
        fail('dist/invite.html does not load a built script from assets/');
    }
}

// The page calls Supabase with the publishable key, which is public by design.
// Never a secret key.
const configPath = join(root, 'src', 'invite', 'config.js');
if (!existsSync(configPath)) {
    fail('src/invite/config.js is missing');
} else {
    const config = readFileSync(configPath, 'utf8');
    if (!/'sb_publishable_[A-Za-z0-9_-]+'/.test(config)) fail('config.js should hold a sb_publishable_ key');
    if (/sb_secret_|service_role|eyJ/.test(config)) fail('config.js holds something that is not a publishable key');
    if (!/'https:\/\/[a-z0-9]+\.supabase\.co'/.test(config)) fail('config.js should hold the project URL');
}

if (problems.length) {
    console.error(`Invite page check failed (${dist ? 'dist' : 'source'}):`);
    for (const p of problems) console.error('  - ' + p);
    process.exit(1);
}
console.log(`Invite page check passed (${dist ? 'dist' : 'source'}).`);
