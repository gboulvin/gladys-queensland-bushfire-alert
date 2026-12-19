// -----------------------------------------------------------------------------
// Queensland bushfire alerts feed (QFES public GeoRSS), no API key.
//
// Same source as the Home Assistant `qld_bushfire` integration. The feed is a
// small RSS 2.0 document with GeoRSS points/polygons; it is parsed here with a
// tiny reader so the integration keeps the SDK as its only dependency.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'feed' });

export const FEED_URL = 'https://publicInfo.qfes.qld.gov.au/data/alerts/bushfireAlert.xml';

// Warning levels, from the least to the most severe.
export const LEVELS = ['advice', 'watch_and_act', 'emergency_warning'];

const EARTH_RADIUS_KM = 6371;

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

function decode(text) {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity) => {
      if (entity[0] === '#') {
        const code =
          entity[1].toLowerCase() === 'x' ? parseInt(entity.slice(2), 16) : Number(entity.slice(1));
        return Number.isFinite(code) ? String.fromCodePoint(code) : match;
      }
      return ENTITIES[entity.toLowerCase()] ?? match;
    })
    .trim();
}

function tag(block, name) {
  const match = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i'));
  return match ? decode(match[1]) : '';
}

/** Normalize a free-text category ("Watch and Act") to a LEVELS key. */
export function levelOf(category) {
  const text = String(category ?? '')
    .toLowerCase()
    .replace(/[^a-z]+/g, '_')
    .replace(/^_|_$/g, '');
  return LEVELS.find((level) => text.includes(level)) ?? 'advice';
}

// "lat lon" of a GeoRSS point, or the centroid of the vertices of a polygon.
function position(block) {
  const point = tag(block, 'georss:point');
  const polygon = tag(block, 'georss:polygon');
  const numbers = (point || polygon)
    .split(/[\s,]+/)
    .filter(Boolean)
    .map(Number);
  if (numbers.length < 2 || numbers.some((n) => !Number.isFinite(n))) {
    return null;
  }
  const pairs = [];
  for (let i = 0; i + 1 < numbers.length; i += 2) {
    pairs.push([numbers[i], numbers[i + 1]]);
  }
  return {
    latitude: pairs.reduce((sum, p) => sum + p[0], 0) / pairs.length,
    longitude: pairs.reduce((sum, p) => sum + p[1], 0) / pairs.length,
  };
}

/**
 * Parse the RSS document.
 * @param {string} xml
 * @returns {{ id: string, title: string, category: string, level: string,
 *   description: string, published: string, latitude: number, longitude: number }[]}
 */
export function parseFeed(xml) {
  const alerts = [];
  for (const [, block] of String(xml).matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi)) {
    const where = position(block);
    if (!where) {
      continue; // an alert without a location cannot be placed
    }
    const title = tag(block, 'title');
    const category = tag(block, 'category');
    alerts.push({
      id: tag(block, 'guid') || tag(block, 'link') || title,
      title,
      category,
      level: levelOf(category),
      description: tag(block, 'description'),
      published: tag(block, 'pubDate'),
      ...where,
    });
  }
  return alerts;
}

/** Great-circle distance in km (haversine). */
export function distanceKm(lat1, lon1, lat2, lon2) {
  const rad = (deg) => (deg * Math.PI) / 180;
  const a =
    Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a)));
}

/**
 * Keep the alerts inside the radius and at/above the minimum level, nearest
 * first, each with its `distance_km` (one decimal).
 */
export function selectNearby(alerts, { latitude, longitude, radius_km, min_level }) {
  const minIndex = Math.max(0, LEVELS.indexOf(min_level));
  return alerts
    .map((alert) => ({
      ...alert,
      distance_km:
        Math.round(distanceKm(latitude, longitude, alert.latitude, alert.longitude) * 10) / 10,
    }))
    .filter((alert) => alert.distance_km <= radius_km && LEVELS.indexOf(alert.level) >= minIndex)
    .sort((a, b) => a.distance_km - b.distance_km);
}

/** Download and parse the feed (network). */
export async function fetchAlerts() {
  logger.debug('Feed request ->', FEED_URL);
  const response = await fetch(FEED_URL, { signal: AbortSignal.timeout(15_000) });
  if (!response.ok) {
    throw new Error(`QFES feed HTTP ${response.status}`);
  }
  return parseFeed(await response.text());
}
