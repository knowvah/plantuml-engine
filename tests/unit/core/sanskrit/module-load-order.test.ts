import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';

// The classes of sanskrit/ reference one another in cycles (PyError <-> PyOps,
// PyDict <-> PySet, PyType <-> Types...). An ES module cycle is harmless only
// when nothing reads the other side at load time, so each module must load
// when it is the first one imported. A regression shows as a TDZ
// ReferenceError ("Cannot access 'X' before initialization").
const SRC = new URL('../../../../src/core/sanskrit/', import.meta.url);
const modules = readdirSync(fileURLToPath(SRC))
  .filter((f) => f.endsWith('.ts'))
  .sort();

describe('module load order', () => {
  it('finds the modules', () => {
    expect(modules.length).toBeGreaterThan(30);
  });

  it.each(modules)('%s loads when imported first', async (file) => {
    vi.resetModules();
    // A type-only module (a type-only module) has an empty namespace; the import itself is the check.
    await expect(import(/* @vite-ignore */ new URL(file, SRC).href)).resolves.toBeTypeOf('object');
  });
});
