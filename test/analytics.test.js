// What the site sends to PostHog (src/analytics/events.js): every event
// carries the brand, and none carries an invite code.
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { BRAND, EVENTS, envFor, prepareEvent, scrubString } from '../src/analytics/events.js';

test('every event carries brand bookdt and the env', () => {
    const out = prepareEvent({ event: '$pageview', properties: { $host: 'bookdt.app' } }, 'production');
    assert.equal(out.properties.brand, BRAND);
    assert.equal(BRAND, 'bookdt');
    assert.equal(out.properties.env, 'production');
    assert.equal(out.properties.$host, 'bookdt.app');
});

test('an event with no properties still gets the brand', () => {
    assert.equal(prepareEvent({ event: 'x' }, 'development').properties.brand, 'bookdt');
});

test('a dropped event stays dropped', () => {
    assert.equal(prepareEvent(null, 'production'), null);
});

test('only bookdt.app counts as production', () => {
    assert.equal(envFor('bookdt.app'), 'production');
    assert.equal(envFor('localhost'), 'development');
    assert.equal(envFor('www.bookdt.app'), 'development');
});

test('the invite code never leaves the page, wherever it hides', () => {
    const code = 'a1b2c3d4e5f6';
    const out = prepareEvent({
        event: '$autocapture',
        properties: {
            $current_url: `https://bookdt.app/invite?code=${code}`,
            $initial_current_url: `https://bookdt.app/invite?utm_source=x&code=${code}#top`,
            $elements: [{ attr__href: `bookdt://invite?code=${code}` }],
            $elements_chain: `a.textlink:attr__href="bookdt://invite?code=${code}"`,
        },
        $set_once: { $initial_current_url: `https://bookdt.app/invite?code=${code}` },
    }, 'production');
    assert.equal(JSON.stringify(out).includes(code), false);
    assert.equal(out.properties.$current_url, 'https://bookdt.app/invite?code=');
    assert.equal(out.properties.$initial_current_url, 'https://bookdt.app/invite?utm_source=x&code=#top');
});

test('the rest of the event stays exactly as the SDK made it', () => {
    const timestamp = new Date('2026-12-16T12:00:00Z');
    const out = prepareEvent({ uuid: 'u-1', event: '$pageview', timestamp, properties: {} }, 'production');
    assert.equal(out.timestamp, timestamp);
    assert.equal(out.uuid, 'u-1');
    assert.equal(out.event, '$pageview');
});

test('other query values are kept', () => {
    assert.equal(scrubString('https://bookdt.app/?utm_source=tiktok&ref=a'), 'https://bookdt.app/?utm_source=tiktok&ref=a');
    assert.equal(scrubString('https://bookdt.app/?zipcode=1'), 'https://bookdt.app/?zipcode=1');
});

test('the key event names are fixed', () => {
    assert.deepEqual(EVENTS, {
        testflightJoinClicked: 'testflight_join_clicked',
        invitePageViewed: 'invite_page_viewed',
    });
});
