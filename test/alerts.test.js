import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  NEW_ALERT_TRIGGER,
  bushfireAlerts,
  resetState,
  summaryText,
} from '../src/devices/bushfireAlerts.js';
import { buildDiscoveredDevices, createPoller } from '../src/devices/index.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { BUSHFIRE_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig();
const keysOf = (list) => (list ?? []).map((e) => e.key);

const alert = (id, distance_km, level = 'advice') => ({
  id,
  title: `Fire ${id}`,
  category: 'Advice',
  level,
  distance_km,
});

beforeEach(() => resetState());

test('normalizeConfig applies defaults and forces types', () => {
  const c = normalizeConfig({ radius_km: '35', min_level: 'bogus', latitude: 'x' });
  assert.equal(c.radius_km, 35);
  assert.equal(c.min_level, 'advice');
  assert.equal(c.latitude, normalizeConfig().latitude);
});

test('every feature carries the mandatory fields', () => {
  const gladys = createFakeGladys();
  for (const device of buildDiscoveredDevices(gladys, config)) {
    for (const f of device.features) {
      for (const k of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
        assert.notEqual(f[k], undefined, `${f.external_id}.${k}`);
      }
    }
  }
});

test('publish stores count, nearest distance and summary', async () => {
  const gladys = createFakeGladys();
  await bushfireAlerts.publish(gladys, [alert('a', 3.2), alert('b', 9)]);
  const states = gladys.fake.states;
  assert.equal(states.find((s) => s.device_feature_external_id.endsWith('count')).state, 2);
  assert.equal(states.find((s) => s.device_feature_external_id.endsWith('nearest')).state, 3.2);
  assert.match(summaryText([alert('a', 3.2)]), /Fire a \(3.2 km\)/);
  assert.equal(summaryText([]), 'No alert nearby');
});

test('the first read seeds, then only new alerts fire a declared trigger', async () => {
  const gladys = createFakeGladys();
  await bushfireAlerts.publish(gladys, [alert('a', 3)]);
  assert.equal(gladys.fake.sceneEvents.length, 0, 'seed read fires nothing');
  await bushfireAlerts.publish(gladys, [alert('a', 3), alert('b', 5, 'emergency_warning')]);
  assert.equal(gladys.fake.sceneEvents.length, 1);
  const [{ key, data }] = gladys.fake.sceneEvents;
  assert.equal(key, NEW_ALERT_TRIGGER);
  const trigger = manifest.scene_triggers.find((t) => t.key === key);
  const declared = [...keysOf(trigger.fields), ...keysOf(trigger.variables)];
  for (const k of Object.keys(data)) {
    assert.ok(declared.includes(k), `data.${k} is not declared`);
  }
  const levels = trigger.fields.find((f) => f.key === 'category').options.map((o) => o.value);
  assert.ok(levels.includes(data.category));
  await bushfireAlerts.publish(gladys, [alert('a', 3), alert('b', 5)]);
  assert.equal(gladys.fake.sceneEvents.length, 1, 'known alerts do not fire again');
});

test('the poller skips reads inside the user interval', async () => {
  const gladys = createFakeGladys();
  const device = { external_id: bushfireAlerts.deviceExternalId(gladys) };
  const original = bushfireAlerts.onPoll;
  let reads = 0;
  bushfireAlerts.onPoll = async () => {
    reads += 1;
  };
  try {
    const poll = createPoller();
    assert.equal(await poll(gladys, device, config), true);
    assert.equal(await poll(gladys, device, config), false);
    assert.equal(reads, 1);
  } finally {
    bushfireAlerts.onPoll = original;
  }
});

function withFeed(t, xml) {
  t.mock.method(globalThis, 'fetch', async () => new Response(xml, { status: 200 }));
}
const XML = `<rss xmlns:georss="x"><channel><item><title>T</title><category>Advice</category>
<guid>g1</guid><georss:point>-27.47 153.03</georss:point></item></channel></rss>`;

test('the refresh_alerts scene action returns the declared outputs', async (t) => {
  withFeed(t, XML);
  const gladys = createFakeGladys();
  const outputs = await SCENE_ACTIONS.refresh_alerts(gladys, { config });
  assert.equal(outputs.count, 1);
  const declared = keysOf(manifest.scene_actions.find((a) => a.key === 'refresh_alerts').outputs);
  for (const k of Object.keys(outputs)) {
    assert.ok(declared.includes(k));
  }
});

test('the test_feed action reports the counts in every language', async (t) => {
  withFeed(t, XML);
  const message = await bushfireAlerts.actions.test_feed(createFakeGladys(), { config });
  for (const lang of ['en', 'fr', 'de', 'es']) {
    assert.ok(message[lang]);
  }
});

test('a feed error propagates so the poll is retried', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('', { status: 503 }));
  await assert.rejects(bushfireAlerts.onPoll(createFakeGladys(), config), /HTTP 503/);
});

test('the widget content is valid, with and without alerts, and refresh works', async (t) => {
  const gladys = createFakeGladys();
  const widget = WIDGETS[BUSHFIRE_STATUS_WIDGET];
  const get = () => widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config });
  assert.deepEqual(validateWidgetContent(await get()), []);
  withFeed(t, XML);
  const content = await get();
  const button = content.components.find((c) => c.type === 'button');
  const message = await widget.action(gladys, { actionKey: button.action.key, params: {}, config });
  assert.ok(message.en.length <= 200);
  const after = await get();
  assert.ok(after.components.some((c) => c.type === 'status'));
  assert.deepEqual(validateWidgetContent(after), []);
  await assert.rejects(widget.action(gladys, { actionKey: 'nope', params: {}, config }), /Unknown/);
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes, Object.keys(WIDGETS));
});

test('live tiles reference published features', async () => {
  const gladys = createFakeGladys();
  const ids = new Set(
    buildDiscoveredDevices(gladys, config).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const content = await WIDGETS[BUSHFIRE_STATUS_WIDGET].get(gladys, { config });
  for (const c of content.components.filter((x) => x.device_feature)) {
    assert.ok(ids.has(c.device_feature));
  }
});
