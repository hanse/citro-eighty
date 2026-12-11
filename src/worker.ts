import {
  createJobWorker,
  setGlobalLoggerContext,
  useJobId,
} from '@devmoods/express-extras';

import { jobs, redis } from './api/config.js';
import * as appJobs from './api/jobs.js';

setGlobalLoggerContext(() => ({
  jobId: useJobId(),
}));

await redis.connect();

const worker = createJobWorker({
  backend: jobs.backend,
  jobs: Object.values(appJobs),
  queues: jobs.queues,
});

await worker.start();
