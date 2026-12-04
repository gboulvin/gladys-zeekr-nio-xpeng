import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createVehicleApi, normalizeStatus } from '../src/vehicleApi.js';
import { config } from './helpers.js';

const json = (body, status = 200) => new Response(JSON.stringify(body), { status });

test('normalizeStatus maps values and keeps the missing ones null', () => {
  const s = normalizeStatus({ battery_level: '55', charging: true, locked: false });
  assert.equal(s.battery_level, 55);
  assert.equal(s.charging, 1);
  assert.equal(s.locked, 0);
  assert.equal(s.range_km, null);
  assert.equal(s.plugged, null);
});

test('the client logs in once, then calls with the bearer token', async () => {
  const calls = [];
  const api = createVehicleApi({
    fetchImpl: async (url, init) => {
      calls.push([url, init.headers.authorization]);
      return url.endsWith('/login') ? json({ token: 't1' }) : json([{ id: 7, model: 'ET5' }]);
    },
  });
  assert.deepEqual(await api.listVehicles(config), [{ id: '7', name: 'ET5' }]);
  await api.listVehicles(config);
  assert.equal(calls.filter(([u]) => u.endsWith('/login')).length, 1);
  assert.equal(calls.at(-1)[1], 'Bearer t1');
});

test('an expired token triggers one new login', async () => {
  let logins = 0;
  let first = true;
  const api = createVehicleApi({
    fetchImpl: async (url) => {
      if (url.endsWith('/login')) {
        logins += 1;
        return json({ token: `t${logins}` });
      }
      if (first) {
        first = false;
        return json({}, 401);
      }
      return json({ battery_level: 40 });
    },
  });
  assert.equal((await api.getStatus(config, 'V')).battery_level, 40);
  assert.equal(logins, 2);
});

test('network and HTTP errors are explicit and never leak the password', async () => {
  const down = createVehicleApi({
    fetchImpl: async () => {
      throw new Error('boom');
    },
  });
  await assert.rejects(down.listVehicles(config), (err) => {
    assert.match(err.message, /unreachable/);
    assert.ok(!err.message.includes(config.password));
    return true;
  });
  const bad = createVehicleApi({ fetchImpl: async () => json({}, 500) });
  await assert.rejects(bad.listVehicles(config), /HTTP 500/);
});

test('an unknown command is refused before any call', async () => {
  const api = createVehicleApi({
    fetchImpl: async () => {
      throw new Error('must not be called');
    },
  });
  await assert.rejects(api.sendCommand(config, 'V', 'explode'), /Unknown command/);
});
