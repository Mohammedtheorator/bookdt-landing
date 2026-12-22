# bookdt-landing

Standalone **public** landing page for `bookdt.app`. Marketing only — no auth, no data, no
backend. This exists so Google OAuth verification has a publicly reachable homepage.

It's a faithful port of the in-app `LandingPage.jsx` (same design, fonts, and `VennIcon`).
The only wiring differences from the in-app version:

- Privacy links point to `https://privacy.bookdt.app` (absolute — must match the OAuth
  consent screen's privacy policy URL exactly).
- The "Join beta" (nav) and "Join the iPhone beta" CTAs point to the TestFlight public link
  (`https://testflight.apple.com/join/YnhysXkk`). Visitors not on an iPhone are pointed to
  `support@bookdt.app` (subject "Android beta").

## Local dev

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # outputs static site to ./dist
npm run preview  # serve the built ./dist locally
npm test         # the invite page's logic
npm run check    # the apple-app-site-association file and the invite page (check:dist after a build)
```

## Invite links open the iPhone app

`public/.well-known/apple-app-site-association` tells iOS that `https://bookdt.app/invite?code=CODE`
opens the bookdt app (`7MAK8NC47Z.app.bookdt`) when it is installed. Every other URL on the
site stays on the web. Apple's rules: no file extension, served over https with no redirect.
GitHub Pages serves it as `application/octet-stream`, which Apple's current docs don't object to.

- `scripts/check-aasa.mjs` checks the file: valid JSON, the one app ID, and which URLs open the
  app and which don't. The Check workflow runs it on every pull request, and the deploy runs it
  on `public/` and on `dist/` before uploading.
- The deploy uses `actions/upload-pages-artifact@v3`, which keeps dotfiles. v4 drops them; v5
  needs `include-hidden-files: true`.
- Since iOS 14, iPhones read the file from Apple's CDN, not from this site. Apple fetches it
  within a day of a change, and phones check about once a week. What Apple holds:
  `curl https://app-site-association.cdn-apple.com/a/v1/bookdt.app`

## The invite page

`https://bookdt.app/invite?code=CODE` is `invite.html`, a second page in the Vite build. GitHub Pages
serves `/invite` from `dist/invite.html` with a 200 and no redirect (a folder, `invite/index.html`,
would answer with a 301). On an iPhone with bookdt installed, iOS opens the app before this page
loads, so the page is for people who don't have the app yet.

- It asks the bookdt database who the link is from (`invite_preview`, in bookdt-app's migration 0042)
  and shows the inviter's handle only. A dead, reset or group code, a suspended inviter, and an
  unknown code all read "This link doesn't work anymore". If the database can't be reached, the page
  still works and says "A friend".
- Three numbered steps at the top: 1 Copy your invite (Copy link), 2 Join the iPhone beta, which
  copies the link first, says "Link copied", then opens TestFlight (a copy that fails still opens
  it), 3 Open bookdt, sign in, and tap "Got an invite link? Paste it" (the app's own button, on its
  first setup step). Then, smaller, "After you install, you can also come back and tap this link
  again", "Already have bookdt? Open it" (`bookdt://invite?code=CODE`) on an iPhone, and "Android
  coming soon" with `support@bookdt.app` (first on Android).
- The link preview (Messages, WhatsApp) is the same for every link, never the inviter's handle:
  `public/invite-card.png` (1200x630), made from `scripts/invite-card.html` by
  `scripts/make-invite-card.sh`.
- The code in the address never leaves the page: `referrer` is `no-referrer` and `robots` is `noindex`.
- `src/invite/config.js` holds the project URL and its publishable key. Both are public by design
  (the key ships in the app and reaches only what the database grants to signed-out callers). A
  build can point elsewhere with `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. If the
  publishable key is ever rotated, update it here too.
- `npm test` runs `test/invite.test.js` (the page's words and choices, in `src/invite/invite.js`).
  `npm run check` and `npm run check:dist` run `scripts/check-invite.mjs` (the head tags, the
  preview image, the copy rules, and no secret key) beside the apple-app-site-association check.

## The support page

`https://bookdt.app/support` is `support.html`, the third page in the Vite build, served with a 200 as
the invite page is. It is the Support URL in App Store Connect, so it must always load and show
`support@bookdt.app`. Plain HTML; its only script is analytics. `scripts/check-support.mjs` (part of
`npm run check` and `check:dist`) checks both, and the copy rules.

## Deploy (GitHub Pages)

Every pull request must show the Check workflow (`.github/workflows/check.yml`) green before it is merged.

1. Create a repo (e.g. `bookdt-landing`) and push this project to the `main` branch.
2. In the repo: **Settings → Pages → Build and deployment → Source = GitHub Actions**.
3. The included workflow (`.github/workflows/deploy.yml`) builds and deploys on every push to `main`.
4. In **Settings → Pages → Custom domain**, enter `bookdt.app`. (`public/CNAME` already carries
   this through the build, so it survives each deploy.)
5. At your DNS (IONOS), point the apex `bookdt.app` at GitHub Pages:
   - Four `A` records → `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - (optional) `AAAA` records for IPv6, and a `www` `CNAME` → `<user>.github.io`
6. Leave "Enforce HTTPS" checked once the cert provisions.

## OAuth consent screen — already correct, don't touch

Homepage `https://bookdt.app` and privacy `https://privacy.bookdt.app` are already set on the
consent screen. Changing either forces a fresh verification cycle, so leave them as-is.

## Analytics (PostHog)

Every page sends to PostHog project 739511 (`src/analytics/`). Every event carries `brand: bookdt`
(one project holds several brands) and `env`, `production` only on bookdt.app itself, so local
runs never count. Pageviews and page leaves, plus two events: `testflight_join_clicked` (`page`,
`location`) on every Join the iPhone beta button, and `invite_page_viewed` (`invite_status`,
`platform`). No session recording, no surveys, no person profiles.

The invite code never reaches PostHog: `before_send` blanks the value after `code=` in every
string of every event (`test/analytics.test.js`). The project token in `src/analytics/config.js`
is public by design (it can only send events); `VITE_POSTHOG_TOKEN` set to nothing turns
analytics off for a build.

