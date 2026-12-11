import { createTestClient } from '@devmoods/express-extras/vitest';

import { redis } from '../api/config.js';
import { app } from '../api/index.js';

beforeAll(async () => {
  await redis.connect();
});

afterAll(async () => {
  await redis.close();
});

test.each(['ready', 'live'])('GET /health/%s', async (type) => {
  const client = await createTestClient(app);

  const response = await client.get(`/health/${type}`);

  await expect(response).toMatchResponse(200, {
    status: 'ok',
    timestamp: expect.any(String),
    type,
  });
});

test('GET /api/unknown is a JSON 404 and not a page', async () => {
  const client = await createTestClient(app);

  const response = await client.get('/api/unknown');

  await expect(response).toMatchResponse(
    404,
    expect.objectContaining({ title: 'Not Found' }),
  );
});

test('GET /api/vehicles needs a user', async () => {
  const client = await createTestClient(app);

  await expect(await client.get('/api/vehicles')).toMatchResponse(401);
});

test('GET /admin needs a user', async () => {
  const client = await createTestClient(app);

  await expect(await client.get('/admin')).toMatchResponse(401);
});

test('PUT /api/charges/:vehicleId without a CSRF token is 403', async () => {
  const client = await createTestClient(app);

  const response = await client.put('/api/charges/1', {
    body: JSON.stringify({ maxCharge: 80, isActive: true }),
  });

  await expect(response).toMatchResponse(403);
});
