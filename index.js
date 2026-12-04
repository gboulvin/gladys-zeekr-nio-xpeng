// -----------------------------------------------------------------------------
// Entry point of the Gladys external integration.
//
// Role of this file: wire the SDK to the device catalog (src/devices/). It holds
// NO hardware logic: all the control "work" lives in the device modules. This
// file only:
//   1. instantiates the SDK (connection, auth, reconnection: handled for you);
//   2. registers the event handlers BEFORE connect();
//   3. connects and publishes the discovered devices.
//
// Environment variables provided by the Gladys supervisor to the container:
//   - GLADYS_HOST_API_URL         (host API URL)
//   - GLADYS_INTEGRATION_TOKEN    (integration-scoped JWT)
//   - GLADYS_INTEGRATION_SELECTOR (integration identifier)
// The SDK reads them automatically: `new GladysIntegration()` is enough.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { isConfigured, normalizeConfig } from './src/config.js';
import {
  createPoller,
  discoverDevices,
  setFeatureValue,
  testConnection,
} from './src/devices/index.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();

// Current configuration (hot-reloaded via onConfigUpdated).
let config = normalizeConfig();

// Fetch the vehicles and publish them. A cloud failure is reported in the
// connection status instead of crashing the integration.
async function publishVehicles() {
  if (!isConfigured(config)) {
    await gladys.setConnectionStatus(false, {
      en: 'Fill in the gateway URL, the account and the password.',
      fr: "Renseignez l'URL de la passerelle, le compte et le mot de passe.",
      de: 'Gateway-URL, Konto und Passwort eintragen.',
      es: 'Indique la URL de la pasarela, la cuenta y la contraseña.',
    });
    return;
  }
  try {
    await gladys.publishDiscoveredDevices(await discoverDevices(gladys, config));
    await gladys.setConnectionStatus(true);
  } catch (err) {
    // The message never carries the credentials (see src/vehicleApi.js).
    logger.error(`Vehicle discovery failed: ${err.message}`);
    await gladys.setConnectionStatus(false, {
      en: 'The vehicle cloud cannot be reached or refuses the account.',
      fr: 'Le cloud des véhicules est injoignable ou refuse le compte.',
      de: 'Die Fahrzeug-Cloud ist nicht erreichbar oder lehnt das Konto ab.',
      es: 'La nube de vehículos no responde o rechaza la cuenta.',
    });
  }
  refreshWidgets(gladys);
}

// --- Discovery: Gladys asks for the list of devices --------------------------
gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing the vehicles');
  await publishVehicles();
});

// --- Command: the user acts on a controllable feature (lock, climate) --------
gladys.onSetValue(async (device, feature, value) => {
  logger.info(`onSetValue <- ${feature.external_id} = ${value}`);
  await setFeatureValue(gladys, device, feature, value, config);
});

// --- Polling: Gladys polls once a minute, the poller honours poll_frequency --
const pollDevice = createPoller();
gladys.onPoll(async (device) => {
  if (!(await pollDevice(gladys, device, config))) {
    logger.debug(`onPoll skipped (not due) for ${device.external_id}`);
  }
});

// --- Manifest actions: buttons in the Configuration screen -------------------
gladys.onAction('test_connection', () => testConnection(config));

// --- Scene actions and dashboard widgets --------------------------------------
for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(gladys, { fields, config }));
}
for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, config }));
  if (typeof widget.action === 'function') {
    gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
      widget.action(gladys, { actionKey, params, settings, config }),
    );
  }
}

// --- Configuration updated by the user ---------------------------------------
gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  await publishVehicles();
});

// --- Connection lifecycle ----------------------------------------------------
gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await publishVehicles();
  } catch (err) {
    logger.error(`Post-connection initialization failed: ${err.message}`);
    await gladys
      .setConnectionStatus(false, {
        en: 'Initialization failed, check the integration logs.',
        fr: "L'initialisation a échoué, consultez les logs de l'intégration.",
      })
      .catch(() => {});
  }
});

// --- Graceful shutdown (handled by the SDK) ----------------------------------
gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

// --- Startup -----------------------------------------------------------------
logger.info('Starting the Zeekr / NIO / XPeng integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
