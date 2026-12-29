import { config, loadConfig, resetConfig } from '@devmoods/config';

import { appConfig } from '../config.js';

afterEach(() => {
  vi.unstubAllEnvs();
  resetConfig();
  loadConfig(appConfig);
});

test('the tests use the test database', () => {
  expect(config.POSTGRES_URL).toMatch(/\/citroen_test$/);
});

test.each(['ENODE_CLIENT_ID', 'ENODE_API_URL'])(
  'a missing %s stops the start',
  (name) => {
    vi.stubEnv(name, '');

    expect(() => loadConfig(appConfig)).toThrow(
      `(${name}): Required value is missing`,
    );
  },
);
