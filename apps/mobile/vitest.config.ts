import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Só a lógica pura de src/lib (sem React Native): os ficheiros testados não importam 'react-native'.
export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
});
