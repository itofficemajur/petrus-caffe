import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import prettier from 'eslint-config-prettier/flat';
import simpleImportSort from 'eslint-plugin-simple-import-sort';

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  // Disable formatting conflicts before applying our compatible readability rules.
  prettier,
  {
    files: ['**/*.{js,jsx,mjs,cjs,ts,tsx}'],
    plugins: { 'simple-import-sort': simpleImportSort },
    rules: {
      'simple-import-sort/imports': 'error',
      'simple-import-sort/exports': 'error',
      curly: ['error', 'all'],
      eqeqeq: ['error', 'always'],
      'no-var': 'error',
      'prefer-const': 'error',
      'padding-line-between-statements': [
        'error',
        { blankLine: 'always', prev: 'import', next: '*' },
        { blankLine: 'any', prev: 'import', next: 'import' },
        { blankLine: 'always', prev: '*', next: 'return' },
      ],
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-console': ['error', { allow: ['warn', 'error'] }],
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['*.css', '**/*.css'],
              message: 'Use the file-local style object and sx instead of CSS imports.',
            },
          ],
        },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector:
            'JSXOpeningElement[name.type="JSXIdentifier"][name.name=/^(div|span|p|a|button|nav|section|main|header|footer|h[1-6]|address|br|svg|path|rect|circle)$/]',
          message:
            'Use a Chakra component from @/components/ui/chakra; preserve HTML semantics with as/asChild.',
        },
        {
          selector: 'JSXAttribute[name.name="style"]',
          message: 'Use sx={style.semantic.element}; do not add inline style props.',
        },
        {
          selector: 'JSXAttribute[name.name="css"]',
          message: 'Use the sx adapter; css is reserved for its internal Chakra v3 bridge.',
        },
        {
          selector: 'JSXAttribute[name.name="sx"] > JSXExpressionContainer > ObjectExpression',
          message:
            'Move the style object into const style in this file and reference its semantic key.',
        },
      ],
    },
  },
  globalIgnores([
    '.next/**',
    '.contentful-build/**',
    'out/**',
    'build/**',
    'coverage/**',
    '.vercel/**',
    'test-results/**',
    'playwright-report/**',
    'migration/**',
    'public/**',
    'next-env.d.ts',
  ]),
]);
