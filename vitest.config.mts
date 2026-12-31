import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

/*
 * The web's unit tests (owner, 2026-12-31). Vite resolves this project's own `tsconfig` paths natively, so
 * `@/lib/...` works in a test exactly as it does in the app, with no second copy of the alias map.
 *
 * `next build`, `tsc`, `eslint` and `check:panels` stay the gates they were; this is a fifth, not a
 * replacement for any of them.
 */
export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  test: {
    environment: 'node',
    include: ['{app,components,hooks,lib,services,store,types}/**/*.test.{ts,tsx}'],
  },
});
