import {
  createJobWorker,
  getLogger,
  setGlobalLoggerContext,
  useJobId,
} from '@devmoods/express-extras';
import { closeSentry } from '@devmoods/sentry';

import { jobs, redis } from './api/config.js';
import * as appJobs from './api/jobs.js';

setGlobalLoggerContext(() => ({
  jobId: useJobId(),
}));

const worker = createJobWorker({
  backend: jobs.backend,
  jobs: Object.values(appJobs),
  queues: jobs.queues,
});

try {
  await redis.connect();
  await worker.start();
} catch (error) {
  // Node only prints an error that is not caught, so Sentry would not get it.
  getLogger('worker').error(error, 'worker failed to start');
  await closeSentry();

  process.exit(1);
}
