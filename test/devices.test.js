import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setup, config } from './helpers.js';
import {
  createPoller,
  discoverDevices,
  findVehicle,
  loadVehicles,
  setFeatureValue,
  testConnection,
} from '../src/devices/index.js';
import { FEATURES } from '../src/devices/vehicle.js';

test('discovery builds one device per vehicle, with the mandatory feature fields', async () => {
  const { gladys } = setup();
  const devices = await discoverDevices(gladys, config);
  assert.equal(devices.length, 1);
  assert.equal(devices[0].external_id, gladys.externalIds('vehicle', 'VIN123').device);
  assert.equal(devices[0].features.length, Object.keys(FEATURES).length);
  for (const f of devices[0].features) {
    for (const key of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
      assert.notEqual(f[key], undefined, `${f.external_id} lacks ${key}`);
    }
  }
  const writable = devices[0].features.filter((f) => !f.read_only);
  assert.equal(writable.length, 2);
});

test('discovery without credentials finds nothing and never calls the cloud', async () => {
  const { gladys } = setup();
  assert.deepEqual(await loadVehicles({ ...config, password: '' }), []);
  assert.deepEqual(await discoverDevices(gladys, { ...config, username: '' }), []);
});

test('a poll publishes the known states', async () => {
  const { gladys, state } = setup();
  state.status.range_km = null;
  const [device] = await discoverDevices(gladys, config);
  const poll = createPoller();
  assert.equal(await poll(gladys, device, config), true);
  const published = gladys.fake.states.map((s) => s.device_feature_external_id);
  assert.ok(published.includes(gladys.externalIds('vehicle', 'VIN123').feature('battery_level')));
  assert.ok(!published.some((id) => id.endsWith('range_km')), 'null values are not published');
});

test('the poller honours poll_frequency', async () => {
  const { gladys } = setup();
  const [device] = await discoverDevices(gladys, config);
  const poll = createPoller();
  assert.equal(await poll(gladys, device, config), true);
  assert.equal(await poll(gladys, device, config), false);
});

test('an unknown device is not polled', async () => {
  const { gladys } = setup();
  assert.equal(await createPoller()(gladys, { external_id: 'nope' }, config), false);
});

test('onSetValue sends the command matching the value', async () => {
  const { gladys, state } = setup();
  const [device] = await discoverDevices(gladys, config);
  const feature = device.features.find((f) => f.external_id.endsWith('locked'));
  await setFeatureValue(gladys, device, feature, 0, config);
  await setFeatureValue(gladys, device, feature, 1, config);
  assert.deepEqual(state.sent, [
    ['VIN123', 'unlock'],
    ['VIN123', 'lock'],
  ]);
  assert.ok(findVehicle(gladys, device.external_id).status, 're-read after the command');
});

test('onSetValue refuses a read-only feature', async () => {
  const { gladys } = setup();
  const [device] = await discoverDevices(gladys, config);
  const feature = device.features.find((f) => f.external_id.endsWith('battery_level'));
  await assert.rejects(setFeatureValue(gladys, device, feature, 1, config), /No command/);
});

test('testConnection reports the vehicles found, or what is missing', async () => {
  setup();
  assert.match((await testConnection(config)).en, /1 vehicle/);
  assert.match((await testConnection({ ...config, password: '' })).en, /Fill in/);
});
