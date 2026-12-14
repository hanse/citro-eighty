import { readFile } from 'node:fs/promises';

// Two copies of @devmoods/config make the app crash at start with
// "access before init". Bump it together with the @devmoods libraries
// that depend on it, so that `pnpm why @devmoods/config` shows one version.
test('pnpm-lock.yaml has one version of @devmoods/config', async () => {
  const lockfile = await readFile(
    new URL('../../pnpm-lock.yaml', import.meta.url),
    'utf8',
  );

  const versions = new Set(
    Array.from(
      lockfile.matchAll(/^ {2}'@devmoods\/config@([^'(]+)':/gm),
      (match) => match[1],
    ),
  );

  expect(
    [...versions],
    'Expected one @devmoods/config version in pnpm-lock.yaml (none found means the lockfile format changed). Two copies crash the app at start: bump it together with the @devmoods libraries that depend on it.',
  ).toHaveLength(1);
});
