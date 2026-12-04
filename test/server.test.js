'use strict';

const { after, before, test } = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('../src/server');

let server;
let baseUrl;

before(async () => {
  server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

test('health and readiness endpoints report success', async () => {
  const health = await fetch(`${baseUrl}/healthz`);
  assert.equal(health.status, 200);
  assert.equal((await health.json()).status, 'healthy');

  const readiness = await fetch(`${baseUrl}/readyz`);
  assert.equal(readiness.status, 200);
  assert.equal((await readiness.json()).status, 'ready');
});

test('summary exposes only synthetic aggregate capacity', async () => {
  const response = await fetch(`${baseUrl}/api/v1/summary`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    cooperative: 'Northbank Urban Growers',
    availableCapacityKg: 800,
    unit: 'kg',
    dataClass: 'synthetic-demo',
  });
});

test('unsupported methods and paths are explicit', async () => {
  const method = await fetch(`${baseUrl}/healthz`, { method: 'POST' });
  assert.equal(method.status, 405);
  assert.equal(method.headers.get('allow'), 'GET');

  const missing = await fetch(`${baseUrl}/missing`);
  assert.equal(missing.status, 404);
  assert.deepEqual(await missing.json(), { error: 'not_found' });
});
