import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
  },
  resolve: {
    alias: {
      'https://cdn.jsdelivr.net/npm/gl-matrix@3.4.3/+esm': 'gl-matrix'
    }
  }
});
