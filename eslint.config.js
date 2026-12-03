import astroPlugin from 'eslint-plugin-astro';
import prettierPlugin from 'eslint-plugin-prettier';

export default [
  ...astroPlugin.configs['flat/recommended'],
  {
    ignores: [
      'dist/',
      'node_modules/',
      '.astro/',
      'coverage/',
      '*.config.js',
      '*.config.mjs',
      'src/layouts/BaseLayout.astro',
      'src/pages/starlight26.astro',
      'src/pages/starlight26/gposes.astro',
      'src/pages/starlight26/volunteer-guide.astro',
      'src/pages/starlight26/.astro/**',
      'src/components/DcComparison.astro',
      'src/components/FlowMatrix.astro',
      'src/components/NetworkDiagram.astro',
      'src/components/RelayFormat.astro',
    ],
  },
  {
    plugins: { prettier: prettierPlugin },
    rules: {
      'prettier/prettier': 'error',
      'astro/no-unused-define-vars-in-style': 'warn',
      'astro/missing-client-only-directive-value': 'warn',
    },
  },
];
