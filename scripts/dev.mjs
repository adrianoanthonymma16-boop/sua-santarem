import { spawn } from 'node:child_process';

const children = [];

function start(command, args) {
  const child = spawn(command, args, { stdio: 'inherit' });
  children.push(child);
  return child;
}

function stop(code = 0) {
  for (const child of children) {
    if (!child.killed) child.kill('SIGTERM');
  }
  process.exit(code);
}

const api = start(process.execPath, [
  '--env-file-if-exists=.env.local',
  '--import',
  'tsx',
  'server/index.ts',
]);

const web = start(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  ['vite', ...process.argv.slice(2)],
);

api.on('exit', (code) => {
  if (code !== 0 && code !== null) stop(code);
});
web.on('exit', (code) => stop(code ?? 0));

process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));
