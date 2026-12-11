import { execFileSync } from 'node:child_process';
import path from 'node:path';

export default async function globalSetup(): Promise<void> {
  const backendRoot = path.resolve(__dirname, '..');
  const command = process.platform === 'win32' ? 'npx.cmd' : 'npx';

  execFileSync(command, ['prisma', 'db', 'push', '--skip-generate'], {
    cwd: backendRoot,
    env: {
      ...process.env,
      DATABASE_URL: 'file:./test.db',
    },
    shell: process.platform === 'win32',
    stdio: 'pipe',
  });
}
