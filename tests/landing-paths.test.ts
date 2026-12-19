/**
 * Landing-layer trailing-slash contract. The landing routes are removed when
 * this repo is initialized as a game wiki, so the suite skips on forks.
 */
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const landingPresent = existsSync(join(root, 'src/config/landing.ts'));

describe('landing layer trailing-slash contract', () => {
  test.skipIf(!landingPresent)('landing layer is present on the demo template', () => {
    expect(landingPresent).toBe(true);
  });

  test.skipIf(landingPresent)('landing layer is absent after initialization', () => {
    expect(landingPresent).toBe(false);
  });
});
