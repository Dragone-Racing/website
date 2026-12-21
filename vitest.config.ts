import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      { test: { name: 'unit', include: ['tests/unit/**/*.test.ts'] } },
      {
        test: {
          name: 'guard',
          include: ['tests/build/**/*.test.ts'],
          testTimeout: 180000,
          fileParallelism: false,
        },
      },
    ],
  },
});
