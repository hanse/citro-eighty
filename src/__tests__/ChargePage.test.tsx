// @vitest-environment jsdom
import { ThemeProvider, ToastProvider } from '@devmoods/ui';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import { AuthProvider } from '../frontend/Auth.js';
import { ChargePage } from '../frontend/ChargePage.js';
import { fetch } from '../frontend/fetch.js';

vi.mock('../frontend/fetch.js', () => ({ fetch: vi.fn() }));

const MINUTE = 60_000;

const user = { id: '1', email: 'a@example.com', linkedVehicles: [] };

let root: Root | undefined;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.useFakeTimers();
});

afterEach(async () => {
  await act(async () => root?.unmount());

  document.body.innerHTML = '';
  vi.mocked(fetch).mockReset();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function vehicle(batteryLevel: number) {
  return {
    id: '1',
    name: 'Citroën ë-C4',
    year: 2024,
    vin: 'vin',
    batteryLevel,
    isCharging: true,
    desiredMaxCharge: 75,
    isActive: false,
    chargingLastUpdated: '2026-12-27T12:00:00Z',
    odometerDistance: 1000,
    odometerLastUpdated: '2026-12-27T12:00:00Z',
  };
}

function answerWith(vehicles: ReturnType<typeof vehicle>[]) {
  vi.mocked(fetch).mockResolvedValue(
    Object.assign(new Response(), { jsonData: vehicles }),
  );
}

async function renderPage() {
  const container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);

  await act(async () =>
    root!.render(
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider currentUser={user}>
            <ChargePage />
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>,
    ),
  );
}

async function wait(ms: number) {
  await act(async () => vi.advanceTimersByTimeAsync(ms));
}

async function clickTryAgain() {
  const button = [...document.querySelectorAll('button')].find((element) =>
    element.textContent.includes('Try again'),
  )!;

  await act(async () => button.click());
}

function changeSlider(value: string) {
  const slider = document.querySelector<HTMLInputElement>('[type="range"]')!;
  const { set } = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    'value',
  )!;

  act(() => {
    set!.call(slider, value);
    slider.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

test('the battery level is loaded again each minute', async () => {
  answerWith([vehicle(50)]);
  await renderPage();

  expect(document.body.textContent).toContain('50%');

  answerWith([vehicle(51)]);
  await wait(MINUTE);

  expect(document.body.textContent).toContain('51%');
});

test('a new load keeps the max charge the user has not saved', async () => {
  answerWith([vehicle(50)]);
  await renderPage();
  changeSlider('90');

  answerWith([vehicle(51)]);
  await wait(MINUTE);

  expect(document.body.textContent).toContain('51%');
  expect(document.body.textContent).toContain('90%');
});

test('a failed load keeps the vehicle, and tries again', async () => {
  answerWith([vehicle(50)]);
  await renderPage();

  vi.mocked(fetch).mockRejectedValue(new Error('Offline'));
  await wait(MINUTE);

  expect(document.body.textContent).toContain('50%');
  expect(document.body.textContent).not.toContain('Could not load');

  answerWith([vehicle(51)]);
  await wait(MINUTE);

  expect(document.body.textContent).toContain('51%');
});

test('no vehicles are not loaded again', async () => {
  answerWith([]);
  await renderPage();

  await wait(5 * MINUTE);

  expect(document.body.textContent).toContain('Connect vehicle');
  expect(fetch).toHaveBeenCalledTimes(1);
});

test('a failed first load says so, and is not tried again by itself', async () => {
  vi.mocked(fetch).mockRejectedValue(new Error('Offline'));
  await renderPage();

  await wait(5 * MINUTE);

  expect(document.body.textContent).toContain('Could not load your vehicles');
  expect(document.body.textContent).not.toContain('Connect vehicle');
  expect(document.body.textContent).toContain('Link new vehicle');
  expect(fetch).toHaveBeenCalledTimes(1);
});

test('"Try again" keeps the message until the vehicles are loaded', async () => {
  vi.mocked(fetch).mockRejectedValue(new Error('Offline'));
  await renderPage();

  let answer!: (response: Awaited<ReturnType<typeof fetch>>) => void;
  vi.mocked(fetch).mockReturnValue(
    new Promise((resolve) => {
      answer = resolve;
    }),
  );
  await clickTryAgain();

  expect(document.body.textContent).toContain('Could not load your vehicles');
  expect(fetch).toHaveBeenCalledTimes(2);

  await act(async () =>
    answer(Object.assign(new Response(), { jsonData: [vehicle(50)] })),
  );

  expect(document.body.textContent).toContain('50%');
  expect(document.body.textContent).not.toContain('Could not load');
});

test('"Try again" can fail and be used again', async () => {
  vi.mocked(fetch).mockRejectedValue(new Error('Offline'));
  await renderPage();
  await clickTryAgain();

  expect(document.body.textContent).toContain('Could not load your vehicles');

  answerWith([]);
  await clickTryAgain();

  expect(document.body.textContent).toContain('Connect vehicle');
  expect(document.body.textContent).not.toContain('Could not load');
});
