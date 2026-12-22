#!/usr/bin/env node
// Checks the support page that https://bookdt.app/support serves, the Support
// URL in App Store Connect.
//
//   node scripts/check-support.mjs          checks support.html
//   node scripts/check-support.mjs --dist   checks the built site in dist/
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = process.argv.includes('--dist');
const base = dist ? join(root, 'dist') : root;
const problems = [];

const path = join(base, 'support.html');
if (!existsSync(path)) {
    problems.push(`${path} is missing`);
} else {
    const html = readFileSync(path, 'utf8');
    if (dist && existsSync(join(base, 'support'))) {
        problems.push('dist/support/ is a folder: GitHub Pages would answer /support with a 301');
    }
    if (!/<title>[^<]+<\/title>/.test(html)) problems.push('support.html has no <title>');
    for (const href of ['mailto:support@bookdt.app', 'https://privacy.bookdt.app"', 'https://privacy.bookdt.app/terms"']) {
        if (!html.includes(`href="${href}`)) problems.push(`support.html has no link to ${href.replace('"', '')}`);
    }
    // The copy rules, as on the invite page.
    const text = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '');
    const banned = [/\bmeetings?\b/i, /\battendees?\b/i, /\borgani[sz]ers?\b/i, /\binvitations?\b/i, /\bbooked\b/i,
        /\bschedul(e|es|ed|ing)\b/i, /\bhang\b/i];
    for (const word of banned) if (word.test(text)) problems.push(`support.html uses a banned word: ${word}`);
    if (html.includes('—')) problems.push('support.html has an em dash');
}

if (problems.length) {
    console.error(`Support page check failed (${dist ? 'dist' : 'source'}):`);
    for (const p of problems) console.error('  - ' + p);
    process.exit(1);
}
console.log(`Support page check passed (${dist ? 'dist' : 'source'}).`);
