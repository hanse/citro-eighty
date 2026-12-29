// @vitest-environment jsdom
import { fetch } from '../frontend/fetch.js';

const send = vi.fn<typeof globalThis.fetch>();

beforeEach(() => {
  document.head.innerHTML = '<meta name="csrf-token" content="csrf">';
  send.mockImplementation(async () => Response.json({ ok: true }));
  vi.stubGlobal('fetch', send);

  // A browser takes a URL without a host. The Request of Node does not.
  const NodeRequest = globalThis.Request;
  vi.stubGlobal(
    'Request',
    class extends NodeRequest {
      constructor(input: RequestInfo | URL, init?: RequestInit) {
        super(
          typeof input === 'string'
            ? new URL(input, 'http://localhost')
            : input,
          init,
        );
      }
    },
  );
});

afterEach(() => {
  document.head.innerHTML = '';
  send.mockReset();
  vi.unstubAllGlobals();
});

test('a change sends the CSRF token of the page, and its body', async () => {
  const response = await fetch('/charges/1', {
    method: 'PUT',
    body: JSON.stringify({ maxCharge: 80 }),
  });

  const request = send.mock.calls[0]![0] as Request;

  expect(new URL(request.url).pathname).toBe('/api/charges/1');
  expect(request.headers.get('X-CSRF-Token')).toBe('csrf');
  expect(request.headers.get('Content-Type')).toBe('application/json');
  await expect(request.json()).resolves.toEqual({ maxCharge: 80 });
  expect(response.jsonData).toEqual({ ok: true });
});

test('a read sends no CSRF token', async () => {
  await fetch('/vehicles');

  const request = send.mock.calls[0]![0] as Request;

  expect(request.headers.has('X-CSRF-Token')).toBe(false);
  expect(request.headers.get('Accept')).toBe('application/json');
});
