/**
 * CLI entry point for `npm run seed`. The actual logic lives in
 * src/services/seed.service.ts, which is also used by the token-protected
 * POST /api/v1/ops/seed route for hosts with no shell access.
 */
import { prisma } from '../src/config/prisma';
import { runSeed } from '../src/services/seed.service';

runSeed()
  .then((result) => {
    console.info('\nSeed complete.');
    result.summary.forEach((line) => console.info(`  ${line}`));
    console.info('');
  })
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
