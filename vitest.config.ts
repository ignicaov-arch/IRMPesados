import { realpathSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  root: realpathSync.native(process.cwd()),
  test: {
    globals: true,
    environment: 'node',
    fileParallelism: false,
    passWithNoTests: false,
    include: ['tests/**/*.spec.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary', 'lcov'],
      include: ['src/domain/**/*.ts', 'src/infra/**/*.ts', 'functions/**/*.ts', 'workers/**/*.ts'],
      exclude: ['node_modules/**', 'dist/**', 'tests/**', '**/*.d.ts', '**/*.types.ts'],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 75,
        statements: 80,
      },
    },
  },
});
