import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname ?? process.cwd(), '..');

/** True while this checkout is still the AnvilWiki demo template. */
export function isDemoTemplate(): boolean {
  const sitePath = join(root, 'src/config/site.ts');
  if (!existsSync(sitePath)) return false;
  const site = readFileSync(sitePath, 'utf8');
  return /name:\s*['"]Anvil Quest Wiki['"]/.test(site) && existsSync(join(root, 'src/config/landing.ts'));
}

export function landingPresent(): boolean {
  return existsSync(join(root, 'src/config/landing.ts'));
}
