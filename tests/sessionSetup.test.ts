import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getModels } from '@/app/lib/models';
import { fetchEphemeralKey, SessionSetupError } from '@/app/lib/realtime';

const invalidResponses = [
  ['empty body', new Response('')],
  ['non-JSON body', new Response('<html>Proxy error</html>')],
  ['JSON null', Response.json(null)],
  ['JSON array', Response.json([])],
  ['JSON string', Response.json('not an object')],
  ['missing key', Response.json({})],
] as const;

for (const [label, response] of invalidResponses) {
  test(`session setup reports a missing key for ${label}`, async (t) => {
    t.mock.method(globalThis, 'fetch', async () => response);

    await assert.rejects(
      fetchEphemeralKey(getModels()),
      (error) =>
        error instanceof SessionSetupError && error.message === 'Missing Realtime client secret.',
    );
  });
}

test('session setup still rejects model mismatches and accepts valid keys', async (t) => {
  const models = getModels();
  const responses = [
    Response.json({ value: 'ek_fixture', models: { ...models, supervisor: 'changed' } }),
    Response.json({ value: 'ek_fixture', models }),
  ];
  t.mock.method(globalThis, 'fetch', async () => responses.shift());
  await assert.rejects(fetchEphemeralKey(models), /Reload/);
  assert.equal(await fetchEphemeralKey(models), 'ek_fixture');
});
