import { getLogger } from '@devmoods/express-extras';

import { Enode } from '../api/enode.js';

const TOKEN = { access_token: 'secret-token', expires_in: 3600 };

function setup(answer: Response) {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(Response.json(TOKEN))
    .mockResolvedValueOnce(answer);
  vi.stubGlobal('fetch', fetch);

  const info = vi.spyOn(getLogger(), 'info').mockImplementation(() => {});

  const enode = new Enode({
    clientId: 'id',
    clientSecret: 'secret',
    apiUrl: 'http://api.test',
    oauthUrl: 'http://oauth.test',
  });

  return { enode, info };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test('the log has no vehicle data and no access token', async () => {
  const vehicles = {
    data: [{ information: { vin: 'VIN123' }, location: { latitude: 59.9 } }],
  };
  const { enode, info } = setup(Response.json(vehicles));

  await expect(enode.vehicles.listByUser('1')).resolves.toEqual(vehicles);

  expect(info.mock.calls).toEqual([
    ['enode oauth response', { code: 200 }],
    ['enode api response', { code: 200 }],
  ]);
});

test('the log has the body of an error', async () => {
  const problem = { title: 'Not Found' };
  const { enode, info } = setup(Response.json(problem, { status: 404 }));

  await expect(enode.vehicles.listByUser('1')).rejects.toThrow('404');

  expect(info).toHaveBeenLastCalledWith('enode api response', {
    code: 404,
    data: problem,
  });
});
