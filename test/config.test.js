import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, isConfigured, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig fills the defaults and empty credentials', () => {
  const config = normalizeConfig();
  assert.equal(config.brand, DEFAULT_CONFIG.brand);
  assert.equal(config.poll_frequency, 300);
  assert.equal(config.api_url, '');
  assert.equal(isConfigured(config), false);
});

test('normalizeConfig trims the URL, coerces numbers and rejects an unknown brand', () => {
  const config = normalizeConfig({
    brand: 'tesla',
    api_url: ' https://x.test/api// ',
    username: ' me ',
    password: 'pw',
    poll_frequency: '600',
    low_battery_threshold: 'abc',
  });
  assert.equal(config.brand, 'zeekr');
  assert.equal(config.api_url, 'https://x.test/api');
  assert.equal(config.username, 'me');
  assert.equal(config.poll_frequency, 600);
  assert.equal(config.low_battery_threshold, 20);
  assert.equal(isConfigured(config), true);
});

test('a chosen brand is kept', () => {
  assert.equal(normalizeConfig({ brand: 'nio' }).brand, 'nio');
});
