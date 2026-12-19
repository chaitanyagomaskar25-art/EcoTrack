import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    fileParallelism: false,
    hookTimeout: 25000,
    testTimeout: 15000,
    env: {
      NODE_ENV: 'test',
      MONGODB_URI: '',
      JWT_SECRET: 'test-jwt-secret-key-12345',
    },
  },
});
