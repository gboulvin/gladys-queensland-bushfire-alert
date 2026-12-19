// -----------------------------------------------------------------------------
// Device: the bushfire alerts around the configured position.
// Features: number of alerts, distance of the nearest one, summary text.
// Polled; fires the `new_bushfire_alert` scene trigger for each new alert.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { fetchAlerts, selectNearby } from '../feed.js';

const DEVICE_TYPE = 'bushfire-alerts';
// One device for the whole feed; the position is a setting, not an identity.
const PLATFORM_DEVICE_ID = 'qfes-bushfire-feed';
export const NEW_ALERT_TRIGGER = 'new_bushfire_alert';
const FEATURE = { COUNT: 'count', NEAREST: 'nearest', SUMMARY: 'summary' };

const logger = createLogger({ name: DEVICE_TYPE });

// Alert ids already seen: the first read only seeds it, so a restart does not
// re-announce the alerts that were already burning.
let seen = null;
let latest = { alerts: [], updatedAt: null };

export function resetState() {
  seen = null;
  latest = { alerts: [], updatedAt: null };
}

/** Last alerts read (for the widget). */
export function latestAlerts() {
  return latest;
}

export function summaryText(alerts) {
  if (alerts.length === 0) {
    return 'No alert nearby';
  }
  // Text states are capped: keep the most useful lines.
  return alerts
    .slice(0, 5)
    .map((a) => `${a.category || 'Alert'}: ${a.title} (${a.distance_km} km)`)
    .join('\n')
    .slice(0, 500);
}

export const bushfireAlerts = {
  key: DEVICE_TYPE,

  deviceExternalId(gladys) {
    return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).device;
  },

  buildDevice(gladys) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    return {
      name: 'Queensland bushfire alerts',
      external_id: ids.device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        {
          name: 'Nearby alerts',
          external_id: ids.feature(FEATURE.COUNT),
          category: DEVICE_FEATURE_CATEGORIES.COUNTER_SENSOR,
          type: DEVICE_FEATURE_TYPES.SENSOR.INTEGER,
          min: 0,
          max: 1000,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
        {
          name: 'Nearest alert distance',
          external_id: ids.feature(FEATURE.NEAREST),
          category: DEVICE_FEATURE_CATEGORIES.DISTANCE_SENSOR,
          type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
          unit: DEVICE_FEATURE_UNITS.KM,
          min: 0,
          max: 5000,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
        {
          name: 'Alert details',
          external_id: ids.feature(FEATURE.SUMMARY),
          category: DEVICE_FEATURE_CATEGORIES.TEXT,
          type: DEVICE_FEATURE_TYPES.TEXT.TEXT,
          min: 0,
          max: 0,
          read_only: true,
          has_feedback: false,
          keep_history: false,
        },
      ],
    };
  },

  actions: {
    async test_feed(gladys, { config }) {
      const all = await fetchAlerts();
      const nearby = selectNearby(all, config);
      return {
        en: `Feed OK: ${all.length} alerts in Queensland, ${nearby.length} within ${config.radius_km} km.`,
        fr: `Flux OK : ${all.length} alertes dans le Queensland, ${nearby.length} dans ${config.radius_km} km.`,
        de: `Feed OK: ${all.length} Warnungen in Queensland, ${nearby.length} im Umkreis von ${config.radius_km} km.`,
        es: `Feed OK: ${all.length} alertas en Queensland, ${nearby.length} a menos de ${config.radius_km} km.`,
      };
    },
  },

  /** Read the feed, publish the states, fire the triggers. Returns the nearby alerts. */
  async onPoll(gladys, config) {
    const nearby = selectNearby(await fetchAlerts(), config);
    await bushfireAlerts.publish(gladys, nearby);
    return nearby;
  },

  async publish(gladys, nearby) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    latest = { alerts: nearby, updatedAt: new Date().toISOString() };
    logger.info(`${nearby.length} alert(s) nearby`);

    const states = [
      { device_feature_external_id: ids.feature(FEATURE.COUNT), state: nearby.length },
      { device_feature_external_id: ids.feature(FEATURE.SUMMARY), text: summaryText(nearby) },
    ];
    // No alert: no distance to report, the previous value would be stale.
    if (nearby.length > 0) {
      states.push({
        device_feature_external_id: ids.feature(FEATURE.NEAREST),
        state: nearby[0].distance_km,
      });
    }
    await gladys.publishStates(states);

    const fresh = seen === null ? [] : nearby.filter((a) => !seen.has(a.id));
    seen = new Set(nearby.map((a) => a.id));
    for (const alert of fresh) {
      await gladys.publishSceneEvent(NEW_ALERT_TRIGGER, {
        device: ids.device,
        category: alert.level,
        title: alert.title.slice(0, 200),
        warning_level: alert.category,
        distance_km: alert.distance_km,
      });
    }
  },

  sceneTriggers: [NEW_ALERT_TRIGGER],
};
