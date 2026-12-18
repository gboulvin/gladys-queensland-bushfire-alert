// Dashboard widget: alerts nearby (live tiles + the nearest alerts + refresh).

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  WIDGET_COLORS,
} from '@gladysassistant/integration-sdk';
import { bushfireAlerts, latestAlerts } from './devices/bushfireAlerts.js';

const logger = createLogger({ name: 'widgets' });

export const BUSHFIRE_STATUS_WIDGET = 'bushfire_status';
const ACTIONS = { REFRESH: 'refresh' };

const LEVEL_COLOR = {
  advice: WIDGET_COLORS.INFO,
  watch_and_act: WIDGET_COLORS.WARNING,
  emergency_warning: WIDGET_COLORS.DANGER,
};

function featureId(gladys, category) {
  return bushfireAlerts.buildDevice(gladys).features.find((f) => f.category === category)
    .external_id;
}

export const WIDGETS = {
  [BUSHFIRE_STATUS_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${BUSHFIRE_STATUS_WIDGET}`);
      const { alerts } = latestAlerts();
      const components = [
        {
          type: 'value',
          label: {
            en: 'Nearby alerts',
            fr: 'Alertes proches',
            de: 'Warnungen in der Nähe',
            es: 'Alertas cercanas',
          },
          icon: 'alert-triangle',
          device_feature: featureId(gladys, DEVICE_FEATURE_CATEGORIES.COUNTER_SENSOR),
        },
        {
          type: 'value',
          label: { en: 'Nearest', fr: 'Plus proche', de: 'Nächste', es: 'Más cercana' },
          icon: 'map-pin',
          device_feature: featureId(gladys, DEVICE_FEATURE_CATEGORIES.DISTANCE_SENSOR),
        },
      ];
      if (alerts.length > 0) {
        components.push({
          type: 'status',
          items: alerts.slice(0, 5).map((alert) => ({
            label: alert.title.slice(0, 40),
            value: `${alert.distance_km} km`,
            color: LEVEL_COLOR[alert.level],
          })),
        });
      } else {
        components.push({
          type: 'text',
          text: {
            en: `No alert within ${config.radius_km} km.`,
            fr: `Aucune alerte dans un rayon de ${config.radius_km} km.`,
            de: `Keine Warnung im Umkreis von ${config.radius_km} km.`,
            es: `Ninguna alerta a menos de ${config.radius_km} km.`,
          },
        });
      }
      components.push({
        type: 'button',
        label: { en: 'Refresh', fr: 'Actualiser', de: 'Aktualisieren', es: 'Actualizar' },
        icon: 'refresh-cw',
        style: 'secondary',
        action: { key: ACTIONS.REFRESH },
      });
      return { ttl_seconds: 300, components };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${BUSHFIRE_STATUS_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        const nearby = await bushfireAlerts.onPoll(gladys, config);
        return {
          en: `${nearby.length} alert(s) nearby.`,
          fr: `${nearby.length} alerte(s) à proximité.`,
          de: `${nearby.length} Warnung(en) in der Nähe.`,
          es: `${nearby.length} alerta(s) cerca.`,
        };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
