import { createCsrfFetch } from '@devmoods/express-extras/client';
import { createFetch } from '@devmoods/fetch';

export const fetch = createFetch({
  fetch: createCsrfFetch({
    token: () =>
      document
        .querySelector('meta[name="csrf-token"]')
        ?.getAttribute('content') ?? '',
  }),
  timeout: 20000,
  getRootUrl: import.meta.env.SSR
    ? () => `${process.env.PUBLIC_URL!}/api`
    : () => '/api',
});
