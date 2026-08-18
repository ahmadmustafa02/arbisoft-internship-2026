import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import eslintConfigPrettier from 'eslint-config-prettier/flat';

/**
 * Flat ESLint config.
 *
 * Coverage: eslint-config-next already lints the whole repo (including
 * app/api/**, lib/**, and prisma/seed.ts) — there is no frontend-only filter.
 * The backend block below adds type-aware async rules for API/Prisma code only.
 */
const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,

  // Backend / Node-oriented TypeScript rules (Route Handlers, lib, seed).
  // projectService enables type-aware checks like no-floating-promises.
  {
    files: ['app/api/**/*.{ts,tsx}', 'lib/**/*.{ts,tsx}', 'prisma/**/*.ts'],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // Catch unhandled Promise rejections in async route/lib code.
      '@typescript-eslint/no-floating-promises': 'error',
      // e.g. passing async functions where void-returning handlers are expected.
      '@typescript-eslint/no-misused-promises': [
        'error',
        { checksVoidReturn: { attributes: false } },
      ],
      // Prefer Promise rejection handling to be explicit in API layers.
      '@typescript-eslint/await-thenable': 'error',
      '@typescript-eslint/no-unnecessary-type-assertion': 'warn',
    },
  },

  // Must come last: turns off ESLint rules that conflict with Prettier.
  eslintConfigPrettier,

  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    '.next/**',
    'out/**',
    'build/**',
    'next-env.d.ts',
    // Generated / lock artifacts
    'node_modules/**',
    'prisma/migrations/**',
  ]),
]);

export default eslintConfig;
