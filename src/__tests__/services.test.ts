import { HttpError } from '@devmoods/fetch';

import { redis } from '../api/config.js';
import { type VehicleRecord } from '../api/enode.js';
import { enode, getEnodeVehicles, getLinkedVehicles } from '../api/services.js';

const USER_ID = 'services-test-user';

beforeAll(async () => {
  await redis.connect();
});

afterEach(async () => {
  vi.restoreAllMocks();
  await getEnodeVehicles.clear(USER_ID);
});

afterAll(async () => {
  await redis.close();
});

function answerWithStatus(status: number) {
  return vi
    .spyOn(enode.vehicles, 'listByUser')
    .mockRejectedValue(new HttpError(new Response(null, { status })));
}

test('a user that Enode does not know has no vehicles', async () => {
  answerWithStatus(404);

  await expect(getLinkedVehicles(USER_ID)).resolves.toEqual([]);
});

test('a vehicle shows at once after the user is made in Enode', async () => {
  const listByUser = answerWithStatus(404);
  await getLinkedVehicles(USER_ID);

  const vehicles = [{ id: '1' }] as VehicleRecord[];
  listByUser.mockResolvedValue({
    data: vehicles,
    pagination: { after: null, before: null },
  });

  await expect(getLinkedVehicles(USER_ID)).resolves.toEqual(vehicles);
});

test('other errors from Enode are not hidden', async () => {
  answerWithStatus(500);

  await expect(getLinkedVehicles(USER_ID)).rejects.toThrow('500');
});
