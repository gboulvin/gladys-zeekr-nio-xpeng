import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { setup, config } from './helpers.js';
import { discoverDevices } from '../src/devices/index.js';
import { FLEET_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';

const widget = WIDGETS[FLEET_STATUS_WIDGET];
const get = (gladys, cfg = config) =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config: cfg });

test('the empty widget explains what to do, and is valid', async () => {
  const { gladys } = setup();
  const content = await get(gladys);
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components[0].type, 'text');
});

test('the fleet widget is valid, live-bound to published features', async () => {
  const { gladys } = setup();
  const devices = await discoverDevices(gladys, config);
  const content = await get(gladys);
  assert.deepEqual(validateWidgetContent(content), []);
  const featureIds = new Set(devices.flatMap((d) => d.features.map((f) => f.external_id)));
  const live = content.components.filter((c) => c.device_feature);
  assert.ok(live.length > 0);
  for (const tile of live) {
    assert.ok(featureIds.has(tile.device_feature));
  }
});

test('the refresh button works, and its toast is short', async () => {
  const { gladys } = setup();
  await discoverDevices(gladys, config);
  const button = (await get(gladys)).components.find((c) => c.type === 'button');
  const message = await widget.action(gladys, {
    actionKey: button.action.key,
    params: button.action.params,
    settings: {},
    config,
  });
  assert.ok(message.en && message.en.length <= 200);
  // The status is now known: the rows are filled and the content stays valid.
  assert.deepEqual(validateWidgetContent(await get(gladys)), []);
});

test('unknown widget actions and vehicles fail', async () => {
  const { gladys } = setup();
  await discoverDevices(gladys, config);
  await assert.rejects(
    widget.action(gladys, { actionKey: 'x', params: {}, settings: {}, config }),
    /Unknown widget action/,
  );
  await assert.rejects(
    widget.action(gladys, {
      actionKey: 'refresh',
      params: { device: 'nope' },
      settings: {},
      config,
    }),
    /Unknown vehicle/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const { gladys } = setup();
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes, Object.keys(WIDGETS));
});
