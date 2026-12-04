// -----------------------------------------------------------------------------
// Scene actions: operations a scene author places in a scene, declared in the
// manifest `scene_actions` and registered by index.js with `onSceneAction`.
// Scene TRIGGERS are fired by the fleet code (src/devices/vehicle.js).
//
// `fields` arrive resolved; a `"source": "devices"` field is the device
// external_id. Throwing fails THIS action only. Never fire a scene event as a
// consequence of an action: a scene bound to it would loop.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { commandVehicle, findVehicle, refreshVehicle } from './devices/index.js';

const logger = createLogger({ name: 'scenes' });

function vehicleOf(gladys, fields) {
  const vehicle = findVehicle(gladys, fields.device);
  if (!vehicle) {
    throw new Error(`Unknown vehicle ${fields.device}`);
  }
  return vehicle;
}

export const SCENE_ACTIONS = {
  async refresh_vehicle(gladys, { fields, config }) {
    logger.info(`Scene action refresh_vehicle <- ${fields.device}`);
    const status = await refreshVehicle(gladys, vehicleOf(gladys, fields), config);
    return {
      battery_level: status.battery_level ?? 0,
      charging: status.charging === 1,
      locked: status.locked === 1,
    };
  },

  async lock_vehicle(gladys, { fields, config }) {
    logger.info(`Scene action lock_vehicle <- ${fields.device}`);
    const lock = fields.lock !== false;
    await commandVehicle(gladys, vehicleOf(gladys, fields), lock ? 'lock' : 'unlock', config);
    return { locked: lock };
  },

  async set_climate(gladys, { fields, config }) {
    logger.info(`Scene action set_climate <- ${fields.device}`);
    const enabled = fields.enabled !== false;
    await commandVehicle(
      gladys,
      vehicleOf(gladys, fields),
      enabled ? 'climate_on' : 'climate_off',
      config,
    );
    return { climate_on: enabled };
  },
};
