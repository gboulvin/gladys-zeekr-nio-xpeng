// -----------------------------------------------------------------------------
// Dashboard widget: the fleet at a glance. The battery tiles are LIVE (bound to
// the device features); the computed rows and buttons come from the last known
// status. Contents are declarative (no HTML), checked in the tests with
// `validateWidgetContent`.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { isConfigured } from './config.js';
import { findVehicle, getFleet, refreshVehicle } from './devices/index.js';
import { DEVICE_TYPE } from './devices/vehicle.js';

const logger = createLogger({ name: 'widgets' });

export const FLEET_STATUS_WIDGET = 'fleet_status';
const ACTIONS = { REFRESH: 'refresh' };

// The content budget is small: show the first vehicles only.
const MAX_VEHICLES = 2;

const text = (en, fr, de, es) => ({ en, fr, de, es });

function vehicleComponents(gladys, vehicle) {
  const ids = gladys.externalIds(DEVICE_TYPE, vehicle.id);
  const status = vehicle.status;
  const flag = (value, yes, no) => (value === null || value === undefined ? '-' : value ? yes : no);
  return [
    { type: 'text', text: vehicle.name, variant: 'heading' },
    {
      type: 'gauge',
      label: text('Battery', 'Batterie', 'Batterie', 'Batería'),
      device_feature: ids.feature('battery_level'),
    },
    {
      type: 'value',
      label: text('Range', 'Autonomie', 'Reichweite', 'Autonomía'),
      icon: 'navigation',
      device_feature: ids.feature('range_km'),
    },
    {
      type: 'status',
      items: [
        {
          label: text('Charging', 'Recharge', 'Laden', 'Carga'),
          icon: 'battery-charging',
          value: status
            ? flag(
                status.charging,
                text('Charging', 'En charge', 'Lädt', 'Cargando'),
                text('Idle', 'Arrêtée', 'Inaktiv', 'Parada'),
              )
            : '-',
          color: status?.charging ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.NEUTRAL,
        },
        {
          label: text('Doors', 'Portes', 'Türen', 'Puertas'),
          icon: 'lock',
          value: status
            ? flag(
                status.locked,
                text('Locked', 'Verrouillées', 'Verriegelt', 'Cerradas'),
                text('Unlocked', 'Déverrouillées', 'Entriegelt', 'Abiertas'),
              )
            : '-',
          color: status?.locked === 0 ? WIDGET_COLORS.WARNING : WIDGET_COLORS.NEUTRAL,
        },
      ],
    },
    {
      type: 'button',
      label: text('Refresh', 'Actualiser', 'Aktualisieren', 'Actualizar'),
      icon: 'refresh-cw',
      style: 'secondary',
      action: { key: ACTIONS.REFRESH, params: { device: ids.device } },
    },
  ];
}

export const WIDGETS = {
  [FLEET_STATUS_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${FLEET_STATUS_WIDGET}`);
      const vehicles = getFleet().slice(0, MAX_VEHICLES);
      if (!isConfigured(config) || vehicles.length === 0) {
        return {
          ttl_seconds: 300,
          components: [
            {
              type: 'text',
              text: text(
                'No vehicle yet: fill in the account in the integration settings.',
                "Aucun véhicule : renseignez le compte dans les réglages de l'intégration.",
                'Noch kein Fahrzeug: Konto in den Integrationseinstellungen eintragen.',
                'Aún no hay vehículos: indique la cuenta en los ajustes de la integración.',
              ),
              variant: 'body',
            },
          ],
        };
      }
      return {
        ttl_seconds: 300,
        components: vehicles.flatMap((vehicle) => vehicleComponents(gladys, vehicle)),
      };
    },

    async action(gladys, { actionKey, params, config }) {
      logger.info(`onWidgetAction <- ${FLEET_STATUS_WIDGET}.${actionKey}`);
      if (actionKey !== ACTIONS.REFRESH) {
        throw new Error(`Unknown widget action: ${actionKey}`);
      }
      const vehicle = findVehicle(gladys, params.device);
      if (!vehicle) {
        throw new Error(`Unknown vehicle ${params.device}`);
      }
      await refreshVehicle(gladys, vehicle, config);
      return text(
        'Vehicle refreshed.',
        'Véhicule actualisé.',
        'Fahrzeug aktualisiert.',
        'Vehículo actualizado.',
      );
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
