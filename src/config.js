// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. This module provides the defaults and normalizes the object
// received from Gladys, so the rest of the code never deals with `undefined`.
// -----------------------------------------------------------------------------

export const BRANDS = ['zeekr', 'nio', 'xpeng'];

// Defaults MUST stay consistent with the `default` values of the manifest.
export const DEFAULT_CONFIG = {
  brand: 'zeekr',
  // Seconds between two reads of the vehicles. Gladys polls at most once a
  // minute: slower intervals are applied by skipping polls (see createPoller).
  poll_frequency: 300,
  // Battery percentage under which `low_battery` fires.
  low_battery_threshold: 20,
};

/**
 * Merge the user config with the defaults and force the types (a form can
 * send numbers as strings). Credentials and the gateway URL have no default.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const brand = BRANDS.includes(raw.brand) ? raw.brand : DEFAULT_CONFIG.brand;
  const number = (key) => {
    const value = Number(raw[key] ?? DEFAULT_CONFIG[key]);
    return Number.isFinite(value) ? value : DEFAULT_CONFIG[key];
  };
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    brand,
    api_url: String(raw.api_url ?? '')
      .trim()
      .replace(/\/+$/, ''),
    username: String(raw.username ?? '').trim(),
    password: String(raw.password ?? ''),
    poll_frequency: number('poll_frequency'),
    low_battery_threshold: number('low_battery_threshold'),
  };
}

/** True when everything needed to reach the cloud is filled in. */
export function isConfigured(config) {
  return Boolean(config.api_url && config.username && config.password);
}
