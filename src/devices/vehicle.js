// -----------------------------------------------------------------------------
// Device type: VEHICLE. One Gladys device per vehicle of the cloud account,
// identified by the id the cloud gives it (never by its name).
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';

export const DEVICE_TYPE = 'vehicle';

// Scene trigger keys, as declared in the manifest.
export const LOW_BATTERY_TRIGGER = 'low_battery';
export const CHARGING_CHANGED_TRIGGER = 'charging_changed';

const C = DEVICE_FEATURE_CATEGORIES;
const T = DEVICE_FEATURE_TYPES;

// Every feature: its status field, its Gladys identity and its command (if
// writable). `name`, `min`, `max`, `read_only`, `has_feedback` are mandatory.
export const FEATURES = {
  battery_level: {
    name: 'Battery level',
    category: C.ELECTRICAL_VEHICLE_BATTERY,
    type: T.ELECTRICAL_VEHICLE_BATTERY.BATTERY_LEVEL,
    unit: DEVICE_FEATURE_UNITS.PERCENT,
    min: 0,
    max: 100,
  },
  range_km: {
    name: 'Estimated range',
    category: C.ELECTRICAL_VEHICLE_BATTERY,
    type: T.ELECTRICAL_VEHICLE_BATTERY.BATTERY_RANGE_ESTIMATE,
    unit: DEVICE_FEATURE_UNITS.KM,
    min: 0,
    max: 2000,
  },
  odometer_km: {
    name: 'Odometer',
    category: C.ELECTRICAL_VEHICLE_STATE,
    type: T.ELECTRICAL_VEHICLE_STATE.ODOMETER,
    unit: DEVICE_FEATURE_UNITS.KM,
    min: 0,
    max: 2000000,
  },
  charging: {
    name: 'Charging',
    category: C.ELECTRICAL_VEHICLE_CHARGE,
    type: T.ELECTRICAL_VEHICLE_CHARGE.CHARGE_ON,
    min: 0,
    max: 1,
  },
  plugged: {
    name: 'Plugged in',
    category: C.ELECTRICAL_VEHICLE_CHARGE,
    type: T.ELECTRICAL_VEHICLE_CHARGE.PLUGGED,
    min: 0,
    max: 1,
  },
  doors_open: {
    name: 'Door open',
    category: C.ELECTRICAL_VEHICLE_STATE,
    type: T.ELECTRICAL_VEHICLE_STATE.DOOR_OPENED,
    min: 0,
    max: 1,
  },
  locked: {
    name: 'Locked',
    category: C.ELECTRICAL_VEHICLE_COMMAND,
    type: T.ELECTRICAL_VEHICLE_COMMAND.LOCK,
    min: 0,
    max: 1,
    writable: true,
    commands: { 1: 'lock', 0: 'unlock' },
  },
  climate_on: {
    name: 'Climate',
    category: C.ELECTRICAL_VEHICLE_CLIMATE,
    type: T.ELECTRICAL_VEHICLE_CLIMATE.CLIMATE_ON,
    min: 0,
    max: 1,
    writable: true,
    commands: { 1: 'climate_on', 0: 'climate_off' },
  },
};

export const vehicleExternalId = (gladys, vehicleId) =>
  gladys.externalIds(DEVICE_TYPE, vehicleId).device;

export function buildDevice(gladys, vehicle) {
  const ids = gladys.externalIds(DEVICE_TYPE, vehicle.id);
  return {
    name: vehicle.name,
    external_id: ids.device,
    should_poll: true,
    poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
    features: Object.entries(FEATURES).map(([key, f]) => ({
      name: f.name,
      external_id: ids.feature(key),
      category: f.category,
      type: f.type,
      ...(f.unit ? { unit: f.unit } : {}),
      min: f.min,
      max: f.max,
      read_only: !f.writable,
      has_feedback: true,
      keep_history: true,
    })),
  };
}

/** Feature key behind a feature external_id of a vehicle, or undefined. */
export function featureKeyOf(gladys, vehicleId, featureExternalId) {
  const ids = gladys.externalIds(DEVICE_TYPE, vehicleId);
  return Object.keys(FEATURES).find((key) => ids.feature(key) === featureExternalId);
}

/** Publish the known values of a status (only the ones that changed). */
export async function publishStatus(gladys, vehicleId, status) {
  const ids = gladys.externalIds(DEVICE_TYPE, vehicleId);
  const states = Object.keys(FEATURES)
    .filter((key) => status[key] !== null && status[key] !== undefined)
    .map((key) => ({ device_feature_external_id: ids.feature(key), state: status[key] }));
  if (states.length > 0) {
    // The heartbeat re-sends an unchanged value every 30 minutes, so it stays
    // recently dated in Gladys.
    await gladys.publishChangedStates(states, { heartbeat: 30 * 60 * 1000 });
  }
}

/**
 * Fire the scene triggers an observed change calls for. `previous` is the last
 * known status, `null` on the first read: no event then, the vehicle did not
 * "change", we just learned about it.
 */
export async function fireTriggers(gladys, vehicle, previous, status, config) {
  if (!previous) {
    return;
  }
  const device = vehicleExternalId(gladys, vehicle.id);
  const threshold = config.low_battery_threshold;
  if (
    status.battery_level !== null &&
    previous.battery_level !== null &&
    previous.battery_level > threshold &&
    status.battery_level <= threshold
  ) {
    await gladys.publishSceneEvent(LOW_BATTERY_TRIGGER, {
      device,
      battery_level: status.battery_level,
    });
  }
  if (
    status.charging !== null &&
    previous.charging !== null &&
    previous.charging !== status.charging
  ) {
    await gladys.publishSceneEvent(CHARGING_CHANGED_TRIGGER, {
      device,
      state: status.charging ? 'started' : 'stopped',
      battery_level: status.battery_level ?? 0,
    });
  }
}
