// Scene actions, keyed by the manifest `scene_actions` key. Scene triggers are
// fired by the device (src/devices/bushfireAlerts.js).

import { createLogger } from '@gladysassistant/integration-sdk';
import { bushfireAlerts } from './devices/bushfireAlerts.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Read the feed now instead of waiting for the next poll.
  async refresh_alerts(gladys, { config }) {
    logger.info('Scene action refresh_alerts');
    const nearby = await bushfireAlerts.onPoll(gladys, config);
    return { count: nearby.length, nearest_km: nearby.length ? nearby[0].distance_km : -1 };
  },
};
