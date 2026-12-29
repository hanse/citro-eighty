import { type SsrRenderOptions } from '@devmoods/express-extras/vite/types';

import { render } from '../entry-server.js';

function renderOptions(): SsrRenderOptions {
  return {
    useDevServer: false,
    placeholders: '',
    nonce: 'nonce',
    csrfToken: 'csrf',
    preamble: '',
    getInitialData: async () => ({ user: null }),
    publicUrl: new URL('http://localhost'),
    assets: { scripts: [], modulePreloads: [], styles: [] },
    fetch: async () => new Response(null, { status: 404 }),
  };
}

test.each([
  ['/faq', 'Home - Citro 80.'],
  ['/auth/magic-link/token', 'Auth - Citro 80.'],
])('the server render of %s gives Helmet the title', async (path, title) => {
  const result = await render(
    new Request(`http://localhost${path}`),
    renderOptions(),
  );

  expect(result.status).toBe(200);
  expect(result.context.title.toString()).toContain(`>${title}</title>`);
});

test('an unknown page is a 404, and says so', async () => {
  const result = await render(
    new Request('http://localhost/unknown'),
    renderOptions(),
  );

  expect(result.status).toBe(404);
  expect(result.html).toContain('404 Not Found');
});
