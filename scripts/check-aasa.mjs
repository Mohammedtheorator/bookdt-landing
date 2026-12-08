// Checks the apple-app-site-association file that makes bookdt invite links
// open the iPhone app (universal links). Run on the source file, and with
// --dist on the built site, so a broken or missing file never deploys:
//   node scripts/check-aasa.mjs
//   node scripts/check-aasa.mjs --dist
//
// Apple's rules (developer.apple.com, "Supporting associated domains" and
// "applinks.Details.Components"): a file named apple-app-site-association
// with no extension, in /.well-known/, served over https with no redirects.
// A components entry matches a URL only when every key it gives matches; "*"
// matches zero or more characters and "?" exactly one, so "?*" is one or
// more. A "?" dictionary matches query items by name.
import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const dir = process.argv.includes('--dist') ? 'dist' : 'public';
const file = path.join(root, dir, '.well-known', 'apple-app-site-association');

// The app: Team ID 7MAK8NC47Z (Membership details), bundle ID app.bookdt.
const APP_ID = '7MAK8NC47Z.app.bookdt';

// Opens in the app: a friend's invite link, https://bookdt.app/invite?code=CODE.
const OPENS_APP = [
  'https://bookdt.app/invite?code=3f9a1c0b7d2e',
  'https://bookdt.app/invite?code=A',
  'https://bookdt.app/invite?utm_source=x&code=3f9a1c0b7d2e',
];
// Stays on the web: the landing page, the privacy link, anything else.
const STAYS_WEB = [
  'https://bookdt.app/',
  'https://bookdt.app/invite',
  'https://bookdt.app/invite?code=',
  'https://bookdt.app/invite?other=3f9a1c0b7d2e',
  'https://bookdt.app/invite/3f9a1c0b7d2e',
  'https://bookdt.app/invite/?code=3f9a1c0b7d2e',
  'https://bookdt.app/invites?code=3f9a1c0b7d2e',
  'https://bookdt.app/p/3f9a1c0b7d2e',
  'https://bookdt.app/index.html',
];

const failures = [];
const fail = (message) => failures.push(message);

function globToRegExp(pattern) {
  const body = [...pattern]
    .map((c) => (c === '*' ? '.*' : c === '?' ? '.' : c.replace(/[.+^${}()|[\]\\/]/g, '\\$&')))
    .join('');
  return new RegExp(`^${body}$`);
}

function componentMatches(component, url) {
  const u = new URL(url);
  if ('/' in component && !globToRegExp(component['/']).test(u.pathname)) return false;
  const query = component['?'];
  if (typeof query === 'string' && !globToRegExp(query).test(u.search.replace(/^\?/, ''))) return false;
  if (query && typeof query === 'object') {
    for (const [name, pattern] of Object.entries(query)) {
      const value = u.searchParams.get(name);
      if (value === null || !globToRegExp(pattern).test(value)) return false;
    }
  }
  if ('#' in component && !globToRegExp(component['#']).test(u.hash.replace(/^#/, ''))) return false;
  return true;
}

// First match wins; an "exclude" match means the web.
function opensApp(components, url) {
  for (const c of components) {
    if (componentMatches(c, url)) return c.exclude !== true;
  }
  return false;
}

let text;
try {
  text = readFileSync(file, 'utf8');
} catch {
  fail(`${path.relative(root, file)} is missing`);
}

if (text !== undefined) {
  if (statSync(file).size > 128 * 1024) fail('the file is over 128 KB, the most Apple reads');
  let json;
  try {
    json = JSON.parse(text);
  } catch (error) {
    fail(`the file is not valid JSON: ${error.message}`);
  }
  if (json) {
    const extra = Object.keys(json).filter((k) => k !== 'applinks');
    if (extra.length) fail(`only applinks belongs here, found: ${extra.join(', ')}`);
    const details = json.applinks?.details;
    if (!Array.isArray(details) || details.length !== 1) {
      fail('applinks.details must hold exactly one entry');
    } else {
      const [entry] = details;
      if (JSON.stringify(entry.appIDs) !== JSON.stringify([APP_ID])) {
        fail(`appIDs must be ["${APP_ID}"], found ${JSON.stringify(entry.appIDs)}`);
      }
      if ('appID' in entry || 'paths' in entry) fail('use appIDs and components only, not the old appID or paths keys');
      const components = entry.components;
      if (!Array.isArray(components) || components.length === 0) {
        fail('components must be a non-empty array');
      } else {
        for (const url of OPENS_APP) if (!opensApp(components, url)) fail(`should open the app: ${url}`);
        for (const url of STAYS_WEB) if (opensApp(components, url)) fail(`should stay on the web: ${url}`);
      }
    }
  }
}

if (failures.length) {
  console.error(`apple-app-site-association check failed (${dir}):`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`apple-app-site-association check passed (${dir}): ${OPENS_APP.length} links open the app, ${STAYS_WEB.length} stay on the web.`);
