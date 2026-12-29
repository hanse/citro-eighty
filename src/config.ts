import { define, t, loadConfig, loadEnvFiles } from '@devmoods/config';
import { config } from '@devmoods/express-extras/config';

declare module '@devmoods/config' {
  interface Config extends ConfigFromDefs<typeof appConfig> {}
}

export const appConfig = define({
  ...config,
  ENODE_CLIENT_ID: t.required(t.string()),
  ENODE_CLIENT_SECRET: t.required(t.string()),
  ENODE_API_URL: t.required(t.string()),
  ENODE_OAUTH_URL: t.required(t.string()),
  // Not required: only the server uses it, and the worker loads this too.
  ENODE_LINK_REDIRECT_URI: t.string(),
});

loadEnvFiles();
loadConfig(appConfig);
