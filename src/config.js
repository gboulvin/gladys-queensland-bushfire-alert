// Configuration filled in by the user from the manifest `config_schema`.
// Defaults MUST stay consistent with the manifest `default` values.

export const DEFAULT_CONFIG = {
  latitude: -27.4698, // Brisbane
  longitude: 153.0251,
  radius_km: 20,
  min_level: 'advice', // 'advice' | 'watch_and_act' | 'emergency_warning'
  // Seconds between two reads of the feed (Gladys polls once a minute at most).
  poll_frequency: 300,
  // Reserved key: only meaningful with both local and cloud transports; this
  // integration is cloud only, so it is ignored.
  GLADYS_PREFER_LOCAL: true,
};

const LEVELS = ['advice', 'watch_and_act', 'emergency_warning'];

function number(value, fallback) {
  const n = Number(value ?? fallback);
  return Number.isFinite(n) ? n : fallback;
}

/** Merge the user config with the defaults, forcing the types. */
export function normalizeConfig(raw = {}) {
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    latitude: number(raw.latitude, DEFAULT_CONFIG.latitude),
    longitude: number(raw.longitude, DEFAULT_CONFIG.longitude),
    radius_km: Math.max(1, number(raw.radius_km, DEFAULT_CONFIG.radius_km)),
    min_level: LEVELS.includes(raw.min_level) ? raw.min_level : DEFAULT_CONFIG.min_level,
    poll_frequency: number(raw.poll_frequency, DEFAULT_CONFIG.poll_frequency),
    GLADYS_PREFER_LOCAL: raw.GLADYS_PREFER_LOCAL !== false,
  };
}
