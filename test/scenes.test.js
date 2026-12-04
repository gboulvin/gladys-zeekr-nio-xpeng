import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { setup, config } from './helpers.js';
import { discoverDevices, getFleet, refreshVehicle } from '../src/devices/index.js';
import { CHARGING_CHANGED_TRIGGER, LOW_BATTERY_TRIGGER } from '../src/devices/vehicle.js';
import { SCENE_ACTIONS } from '../src/scenes.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const declaration = (list, key) => manifest[list].find((e) => e.key === key);
const keysOf = (list) => (list ?? []).map((e) => e.key);

async function ready() {
  const ctx = setup();
  const [device] = await discoverDevices(ctx.gladys, config);
  return { ...ctx, device: device.external_id };
}

function assertDeclared(list, key, data, kinds) {
  const entry = declaration(list, key);
  const declared = kinds.flatMap((kind) => keysOf(entry[kind]));
  for (const [k, v] of Object.entries(data)) {
    assert.ok(declared.includes(k), `${key}.${k} is not declared, the core would drop it`);
    assert.ok(v === null || typeof v !== 'object', `${key}.${k} must be a primitive`);
  }
}

test('the first read fires no event', async () => {
  const { gladys } = await ready();
  await refreshVehicle(gladys, getFleet()[0], config);
  assert.equal(gladys.fake.sceneEvents.length, 0);
});

test('low_battery fires once when the level crosses the threshold', async () => {
  const { gladys, state } = await ready();
  const vehicle = getFleet()[0];
  await refreshVehicle(gladys, vehicle, config);
  state.status.battery_level = 19;
  await refreshVehicle(gladys, vehicle, config);
  state.status.battery_level = 15;
  await refreshVehicle(gladys, vehicle, config);
  const events = gladys.fake.sceneEvents.filter((e) => e.key === LOW_BATTERY_TRIGGER);
  assert.equal(events.length, 1);
  assert.equal(events[0].data.battery_level, 19);
  assertDeclared('scene_triggers', LOW_BATTERY_TRIGGER, events[0].data, ['fields', 'variables']);
});

test('charging_changed fires on start and stop, with a declared state option', async () => {
  const { gladys, state, device } = await ready();
  const vehicle = getFleet()[0];
  await refreshVehicle(gladys, vehicle, config);
  state.status.charging = 1;
  await refreshVehicle(gladys, vehicle, config);
  state.status.charging = 0;
  await refreshVehicle(gladys, vehicle, config);
  const events = gladys.fake.sceneEvents.filter((e) => e.key === CHARGING_CHANGED_TRIGGER);
  assert.deepEqual(
    events.map((e) => e.data.state),
    ['started', 'stopped'],
  );
  const options = declaration('scene_triggers', CHARGING_CHANGED_TRIGGER)
    .fields.find((f) => f.key === 'state')
    .options.map((o) => o.value);
  for (const e of events) {
    assert.ok(options.includes(e.data.state));
    assert.equal(e.data.device, device);
    assertDeclared('scene_triggers', CHARGING_CHANGED_TRIGGER, e.data, ['fields', 'variables']);
  }
});

test('refresh_vehicle returns the declared outputs', async () => {
  const { gladys, device } = await ready();
  const out = await SCENE_ACTIONS.refresh_vehicle(gladys, { fields: { device }, config });
  assert.deepEqual(out, { battery_level: 60, charging: false, locked: true });
  assertDeclared('scene_actions', 'refresh_vehicle', out, ['outputs']);
});

test('lock_vehicle and set_climate send their commands', async () => {
  const { gladys, state, device } = await ready();
  const lock = await SCENE_ACTIONS.lock_vehicle(gladys, {
    fields: { device, lock: false },
    config,
  });
  const climate = await SCENE_ACTIONS.set_climate(gladys, { fields: { device }, config });
  assert.deepEqual(state.sent, [
    ['VIN123', 'unlock'],
    ['VIN123', 'climate_on'],
  ]);
  assertDeclared('scene_actions', 'lock_vehicle', lock, ['outputs']);
  assertDeclared('scene_actions', 'set_climate', climate, ['outputs']);
});

test('an action on an unknown vehicle fails', async () => {
  const { gladys } = await ready();
  await assert.rejects(
    SCENE_ACTIONS.refresh_vehicle(gladys, { fields: { device: 'nope' }, config }),
    /Unknown vehicle/,
  );
});
