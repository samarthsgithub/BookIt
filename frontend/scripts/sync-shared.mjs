// Copies the shared validation module from the backend (the source of truth) into the frontend.
// Run with `npm run sync:shared` after changing anything in backend/src/validation/shared.
import { cpSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const source = resolve(here, '../../backend/src/validation/shared');
const target = resolve(here, '../src/lib/validation');

if (!existsSync(source)) {
  console.error(`Shared source not found at ${source}`);
  process.exit(1);
}
cpSync(source, target, { recursive: true });
console.log(`Synced shared validation: ${source} -> ${target}`);
