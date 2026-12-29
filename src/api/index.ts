import {
  assertCsrfConfig,
  before,
  createRouter,
  errorHandler,
  getLogger,
  impress,
  notFound,
  resources,
} from '@devmoods/express-extras';
import { createSsrMiddleware } from '@devmoods/express-extras/vite/ssr';
import { admin } from '@devmoods/postgres-admin';
import { closeSentry } from '@devmoods/sentry';
import { type } from 'arktype';

import { auth, filterUser } from './auth.js';
import { jobsResource, postgres, redis } from './config.js';
import { type VehicleRecord } from './enode.js';
import { postSlackMessageJob } from './jobs.js';
import {
  enode,
  getLinkedVehicles,
  getVehicleSettings,
  saveVehicle,
} from './services.js';

// They start in this order, and stop in the reverse order.
export const app = impress({
  resources: [
    // First, so it is flushed last.
    { name: 'sentry', afterShutdown: () => closeSentry() },
    resources.postgres(postgres),
    resources.redis(redis, { connectTimeoutMs: 10_000, stopTimeoutMs: 5000 }),
    jobsResource,
    { name: 'ssr', start: () => ssr.start(), stop: () => ssr.stop() },
  ],
  onStart() {
    // Fail at start, not on the first login or page, when a secret is missing.
    auth.assertConfig();
    assertCsrfConfig();
  },
});

const logger = getLogger();

app.use(
  before({
    csrf: true,
    auth,
    // Each page asks for it. An empty script, unless a proxy in front of the
    // app answers first.
    analyticsScript: '/analytics.js',
  }),
);

app.use('/api/auth', auth.createRouter());

app.use(
  '/admin',
  auth.protect((u) => u.isSuperuser),
  admin({
    postgres,
    uiOptions: {
      title: 'Citro 80.',
    },
  }),
);

const api = createRouter();
app.use('/api', api);

api.post('/setup', {}, auth.protect(), async () => {
  const user = auth.useCurrentUser()!;
  logger.info('setup initiated', { user });
  const link = await enode.users.link(user.id);

  await postSlackMessageJob.delay({
    message: `User ${user.id} initiated a vehicle setup`,
  });

  return {
    url: link.linkUrl,
  };
});

api.get('/vehicles', {}, auth.protect(), async () => {
  const user = auth.useCurrentUser()!;
  const linkedVehicles = await getLinkedVehicles(user.id);
  const settingsByVehicleId = await getVehicleSettings(
    linkedVehicles.map((v) => v.id),
  );

  const displayName = (v: VehicleRecord) => {
    return (
      v.information.displayName ||
      `${v.information.brand} ${v.information.model}`
    );
  };

  return linkedVehicles.map((v) => ({
    id: v.id,
    vin: v.information.vin,
    name: displayName(v),
    year: v.information.year,
    batteryLevel: v.chargeState.batteryLevel,
    isCharging: v.chargeState.isCharging,
    chargingLastUpdated: v.chargeState.lastUpdated,
    odometerDistance: v.odometer.distance,
    odometerLastUpdated: v.odometer.lastUpdated,
    desiredMaxCharge: Number(settingsByVehicleId[v.id]?.['maxCharge'] || '75'),
    isActive: settingsByVehicleId[v.id]?.['isActive'] || false,
  }));
});

const chargeInput = type({
  maxCharge: '0<=number<=100',
  isActive: 'boolean',
});

api.put(
  '/charges/:vehicleId',
  { request: chargeInput },
  auth.protect(),
  async (req) => {
    const user = auth.useCurrentUser()!;
    const vehicleId = req.params.vehicleId;
    const { maxCharge, isActive } = req.body;
    const payload = { maxCharge, isActive };

    await postgres.transaction(async () => {
      await saveVehicle(user.id, vehicleId, payload);
    });

    await postSlackMessageJob.delay({
      message: `User ${user.id} updated vehicle ${vehicleId} to ${JSON.stringify(
        payload,
      )}`,
    });

    return payload;
  },
);

// Otherwise the page for unknown URLs would answer.
api.use(notFound());

const ssr = createSsrMiddleware({
  // For HMR with the dev server
  server: app.server,
  async getInitialData() {
    const user = auth.useCurrentUser();
    return {
      user: user ? filterUser(user) : undefined,
    };
  },
});
app.use(ssr);
app.use(notFound());
app.use(errorHandler());
