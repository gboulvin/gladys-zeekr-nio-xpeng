// -----------------------------------------------------------------------------
// Cloud client for the vehicles.
//
// Zeekr, NIO and XPeng publish no public API: the community clients (the Home
// Assistant integrations) all go through the maker's mobile-app cloud, with
// endpoints that change without notice. This client therefore speaks one small
// REST contract, the same for the three brands, to the gateway whose URL the
// user configures (`api_url`):
//
//   POST {api_url}/login                        { brand, username, password } -> { token }
//   GET  {api_url}/vehicles                     -> [{ id, name, model }]
//   GET  {api_url}/vehicles/{id}/status         -> raw status (see normalizeStatus)
//   POST {api_url}/vehicles/{id}/commands/{cmd} -> 2xx when accepted
//
// The token lives in memory only and is never logged.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'vehicle-api' });

export const COMMANDS = ['lock', 'unlock', 'climate_on', 'climate_off'];

const REQUEST_TIMEOUT_MS = 15_000;

const asNumber = (value) => {
  const number = Number(value);
  return value === null || value === undefined || !Number.isFinite(number) ? null : number;
};
const asFlag = (value) => (value === null || value === undefined ? null : value ? 1 : 0);

/**
 * Map a raw status onto the canonical one the devices publish. Missing values
 * stay `null` (never published), so a brand without a sensor loses nothing.
 */
export function normalizeStatus(raw = {}) {
  return {
    battery_level: asNumber(raw.battery_level),
    range_km: asNumber(raw.range_km),
    odometer_km: asNumber(raw.odometer_km),
    charging: asFlag(raw.charging),
    plugged: asFlag(raw.plugged),
    locked: asFlag(raw.locked),
    doors_open: asFlag(raw.doors_open),
    climate_on: asFlag(raw.climate_on),
  };
}

export class VehicleApiError extends Error {}

export function createVehicleApi({ fetchImpl = fetch } = {}) {
  let token = null;
  let tokenKey = null;

  async function request(config, path, { method = 'GET', body, auth = true } = {}) {
    const headers = { 'content-type': 'application/json', accept: 'application/json' };
    if (auth) {
      headers.authorization = `Bearer ${token}`;
    }
    let response;
    try {
      response = await fetchImpl(`${config.api_url}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (err) {
      throw new VehicleApiError(`Cloud unreachable: ${err.message}`);
    }
    if (response.status === 401 || response.status === 403) {
      token = null;
      throw Object.assign(new VehicleApiError('Cloud refused the credentials'), { auth: true });
    }
    if (!response.ok) {
      throw new VehicleApiError(`Cloud answered HTTP ${response.status}`);
    }
    return response.status === 204 ? null : response.json();
  }

  async function login(config) {
    const key = `${config.brand}|${config.api_url}|${config.username}|${config.password}`;
    if (token && tokenKey === key) {
      return;
    }
    const { brand, username, password } = config;
    const answer = await request(config, '/login', {
      method: 'POST',
      body: { brand, username, password },
      auth: false,
    });
    if (!answer?.token) {
      throw new VehicleApiError('Cloud login returned no token');
    }
    token = answer.token;
    tokenKey = key;
    logger.info('Logged in to the vehicle cloud');
  }

  // One retry after an expired token: log in again, then replay.
  async function authed(config, path, options) {
    await login(config);
    try {
      return await request(config, path, options);
    } catch (err) {
      if (!err.auth) {
        throw err;
      }
      await login(config);
      return request(config, path, options);
    }
  }

  return {
    async listVehicles(config) {
      const list = await authed(config, '/vehicles');
      return (Array.isArray(list) ? list : [])
        .filter((vehicle) => vehicle?.id)
        .map((vehicle) => ({
          id: String(vehicle.id),
          name: String(vehicle.name || vehicle.model || vehicle.id),
        }));
    },
    async getStatus(config, vehicleId) {
      return normalizeStatus(
        await authed(config, `/vehicles/${encodeURIComponent(vehicleId)}/status`),
      );
    },
    async sendCommand(config, vehicleId, command) {
      if (!COMMANDS.includes(command)) {
        throw new VehicleApiError(`Unknown command ${command}`);
      }
      await authed(config, `/vehicles/${encodeURIComponent(vehicleId)}/commands/${command}`, {
        method: 'POST',
      });
    },
  };
}
