import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { normalizeConfig } from '../src/config.js';
import { resetFleet, setVehicleApi } from '../src/devices/index.js';

export const config = normalizeConfig({
  brand: 'nio',
  api_url: 'https://gateway.test/api',
  username: 'me',
  password: 'secret',
});

export const STATUS = {
  battery_level: 60,
  range_km: 300,
  odometer_km: 12000,
  charging: 0,
  plugged: 0,
  locked: 1,
  doors_open: 0,
  climate_on: 0,
};

/** A fake cloud: `state.status` is what the vehicle reports, `state.sent` the commands. */
export function setup() {
  const state = { status: { ...STATUS }, sent: [] };
  setVehicleApi({
    listVehicles: async () => [{ id: 'VIN123', name: 'My NIO' }],
    getStatus: async () => ({ ...state.status }),
    sendCommand: async (_cfg, id, command) => {
      state.sent.push([id, command]);
    },
  });
  resetFleet();
  return { gladys: createFakeGladys(), state };
}
