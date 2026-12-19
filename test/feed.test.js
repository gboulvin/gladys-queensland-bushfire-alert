import { test } from 'node:test';
import assert from 'node:assert/strict';
import { distanceKm, levelOf, parseFeed, selectNearby } from '../src/feed.js';

const XML = `<?xml version="1.0"?>
<rss version="2.0" xmlns:georss="http://www.georss.org/georss"><channel>
<item><title>Grass fire &amp; smoke</title><category>Watch and Act</category>
<guid>a1</guid><pubDate>Fri, 18 Dec 2026 01:00:00 GMT</pubDate>
<description><![CDATA[Fire near <b>town</b>]]></description><georss:point>-27.50 153.03</georss:point></item>
<item><title>Far away</title><category>Advice</category><guid>a2</guid>
<georss:polygon>-20 145 -20 146 -21 146 -21 145</georss:polygon></item>
<item><title>No place</title><guid>a3</guid></item>
<item><title>Emergency</title><category>Emergency Warning</category><guid>a4</guid>
<georss:point>-27.45 153.00</georss:point></item>
</channel></rss>`;

test('parseFeed reads items, decodes text and skips items without a location', () => {
  const alerts = parseFeed(XML);
  assert.deepEqual(
    alerts.map((a) => a.id),
    ['a1', 'a2', 'a4'],
  );
  assert.equal(alerts[0].title, 'Grass fire & smoke');
  assert.equal(alerts[0].description, 'Fire near <b>town</b>');
  assert.equal(alerts[0].level, 'watch_and_act');
  assert.ok(Math.abs(alerts[1].latitude - -20.5) < 1e-9, 'polygon centroid');
});

test('levelOf maps categories, unknown ones fall back to advice', () => {
  assert.equal(levelOf('Emergency Warning'), 'emergency_warning');
  assert.equal(levelOf('whatever'), 'advice');
});

test('distanceKm is about 1 degree of latitude = 111 km', () => {
  assert.ok(Math.abs(distanceKm(0, 0, 1, 0) - 111.2) < 0.5);
});

test('selectNearby filters by radius and level, nearest first', () => {
  const base = { latitude: -27.4698, longitude: 153.0251, radius_km: 20, min_level: 'advice' };
  const all = selectNearby(parseFeed(XML), base);
  assert.deepEqual(
    all.map((a) => a.id),
    ['a4', 'a1'],
  );
  const urgent = selectNearby(parseFeed(XML), { ...base, min_level: 'emergency_warning' });
  assert.deepEqual(
    urgent.map((a) => a.id),
    ['a4'],
  );
});
