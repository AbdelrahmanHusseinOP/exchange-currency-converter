import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

const config = [
  ...nextVitals,
  ...nextTs,
  {
    ignores: ['.next/**', 'node_modules/**', 'next-env.d.ts', 'coverage/**'],
  },
  {
    files: ['components/**', 'context/**', 'pages/_app.tsx', 'pages/_document.tsx'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/lib/server/*', '**/lib/server/*'],
              message: 'lib/server is server-only. Call an API route instead.',
            },
          ],
        },
      ],
    },
  },
];

export default config;
