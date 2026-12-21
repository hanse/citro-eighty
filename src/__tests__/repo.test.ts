import { execFileSync } from 'node:child_process';

// Tracked files plus new files git does not ignore.
function repoFiles() {
  return execFileSync(
    'git',
    ['ls-files', '-z', '--cached', '--others', '--exclude-standard'],
    { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
  )
    .split('\0')
    .filter(Boolean);
}

test('no CLAUDE.md files; agent rules go in AGENTS.md', () => {
  const files = repoFiles().filter(
    (file) => file.split('/').at(-1) === 'CLAUDE.md',
  );

  expect(files).toEqual([]);
});

test('no .hagos files are committed', () => {
  const files = repoFiles().filter(
    (file) => file === '.hagos' || file.startsWith('.hagos/'),
  );

  expect(files).toEqual([]);
});
