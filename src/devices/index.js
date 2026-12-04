// -----------------------------------------------------------------------------
// Fleet registry: the vehicles of the cloud account, their last known status,
// and the operations every surface (Gladys commands, polling, scene actions,
// widgets) goes through.
// -----------------------------------------------------------------------------

import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { isConfigured } from '../config.js';
import { createVehicleApi } from '../vehicleApi.js';
import {
  CHARGING_CHANGED_TRIGGER,
  FEATURES,
  LOW_BATTERY_TRIGGER,
  buildDevice,
  featureKeyOf,
  fireTriggers,
  publishStatus,
  vehicleExternalId,
} from './vehicle.js';

// Scene trigger keys the code fires: each must be declared in the manifest.
export const SCENE_TRIGGER_KEYS = [LOW_BATTERY_TRIGGER, CHARGING_CHANGED_TRIGGER];

// Replaceable in the tests: no network there.
let api = createVehicleApi();
export function setVehicleApi(replacement) {
  api = replacement;
}

// id -> { id, name, status }. Rebuilt by discovery, filled by the polls.
const fleet = new Map();
export function resetFleet() {
  fleet.clear();
}
export const getFleet = () => [...fleet.values()];

/** Ask the cloud for the vehicles and remember them. */
export async function loadVehicles(config) {
  if (!isConfigured(config)) {
    return [];
  }
  const vehicles = await api.listVehicles(config);
  for (const vehicle of vehicles) {
    fleet.set(vehicle.id, { ...fleet.get(vehicle.id), ...vehicle });
  }
  return vehicles;
}

/** Discovery payload: one device per vehicle. */
export async function discoverDevices(gladys, config) {
  const vehicles = await loadVehicles(config);
  return vehicles.map((vehicle) => buildDevice(gladys, vehicle));
}

/** Vehicle behind a Gladys device external_id, or undefined. */
export function findVehicle(gladys, externalId) {
  return getFleet().find((vehicle) => vehicleExternalId(gladys, vehicle.id) === externalId);
}

/** Read the cloud, publish the states, fire the triggers. Returns the status. */
export async function refreshVehicle(gladys, vehicle, config) {
  const status = await api.getStatus(config, vehicle.id);
  const previous = vehicle.status ?? null;
  vehicle.status = status;
  await publishStatus(gladys, vehicle.id, status);
  await fireTriggers(gladys, vehicle, previous, status, config);
  return status;
}

/** Run a command on a vehicle, then re-read it so Gladys shows the outcome. */
export async function commandVehicle(gladys, vehicle, command, config) {
  await api.sendCommand(config, vehicle.id, command);
  try {
    await refreshVehicle(gladys, vehicle, config);
  } catch {
    // The command went through: a failed re-read must not fail it.
  }
}

/** `onSetValue`: a user acted on a writable feature. */
export async function setFeatureValue(gladys, device, feature, value, config) {
  const vehicle = findVehicle(gladys, device.external_id);
  const key = vehicle && featureKeyOf(gladys, vehicle.id, feature.external_id);
  const command = key && FEATURES[key].commands?.[value];
  if (!command) {
    throw new Error(`No command for ${feature.external_id}`);
  }
  await commandVehicle(gladys, vehicle, command, config);
}

// Gladys' poll ticks drift by a few ms: a read due within the next half-minute
// runs now, so a 300 s interval does not slip to 360 s.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

/**
 * Create the `onPoll` dispatcher honouring the user's `poll_frequency`.
 * Resolves `true` when the vehicle was read, `false` when skipped. A read that
 * throws is retried at the next poll.
 */
export function createPoller() {
  const lastReads = new Map();
  return async function pollDevice(gladys, device, config) {
    const vehicle = findVehicle(gladys, device.external_id);
    if (!vehicle) {
      return false;
    }
    const now = Date.now();
    const lastRead = lastReads.get(vehicle.id);
    if (
      lastRead !== undefined &&
      now - lastRead < config.poll_frequency * 1000 - POLL_TOLERANCE_MS
    ) {
      return false;
    }
    await refreshVehicle(gladys, vehicle, config);
    lastReads.set(vehicle.id, now);
    return true;
  };
}

/** Handler of the `test_connection` manifest action. */
export async function testConnection(config) {
  if (!isConfigured(config)) {
    return {
      en: 'Fill in the gateway URL, the account and the password first.',
      fr: "Renseignez d'abord l'URL de la passerelle, le compte et le mot de passe.",
      de: 'Geben Sie zuerst Gateway-URL, Konto und Passwort ein.',
      es: 'Indique primero la URL de la pasarela, la cuenta y la contraseña.',
    };
  }
  const vehicles = await loadVehicles(config);
  return {
    en: `Connected: ${vehicles.length} vehicle(s) found.`,
    fr: `Connecté : ${vehicles.length} véhicule(s) trouvé(s).`,
    de: `Verbunden: ${vehicles.length} Fahrzeug(e) gefunden.`,
    es: `Conectado: ${vehicles.length} vehículo(s) encontrado(s).`,
  };
}
