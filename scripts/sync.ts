import { closePool } from '../server/db.ts';
import { closeRedis } from '../server/redis.ts';
import { refreshSantaremPath, type Source } from '../server/santarem.ts';

const ENDPOINTS: Array<{ source: Source; path: string[] }> = [
  { source: 'transparencia', path: ['despesas'] },
  { source: 'transparencia', path: ['receitas'] },
  { source: 'transparencia', path: ['diarias'] },
];

let failed = false;

for (const endpoint of ENDPOINTS) {
  const label = `${endpoint.source}/${endpoint.path.join('/')}`;
  try {
    await refreshSantaremPath(endpoint.source, endpoint.path);
    console.log(`[sync] updated ${label}`);
  } catch (error) {
    failed = true;
    console.error(
      `[sync] failed ${label}:`,
      error instanceof Error ? error.message : error,
    );
  }
}

await Promise.allSettled([closePool(), closeRedis()]);
process.exit(failed ? 1 : 0);
