import astroPlugin from 'eslint-plugin-astro';
import prettierPlugin from 'eslint-plugin-prettier';
import jsxA11yPlugin from '@htmlacademy/eslint-plugin-jsx-a11y';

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
      'src/pages/moderation.astro',
      'src/pages/starlight26/volunteer-guide.astro',
      'src/pages/starlight26/.astro/**',
      'src/components/DcComparison.astro',
      'src/components/FlowMatrix.astro',
      'src/components/NetworkDiagram.astro',
      'src/components/RelayFormat.astro',
    ],
  },
  {
    plugins: { prettier: prettierPlugin, 'jsx-a11y': jsxA11yPlugin },
    // In .astro templates the HTML `for` attribute is the label association
    // (there is no JSX htmlFor), so teach jsx-a11y to accept it via settings.
    settings: { 'jsx-a11y': { attributes: { for: ['for', 'htmlFor'] } } },
    rules: {
      'prettier/prettier': 'error',
      'astro/no-unused-define-vars-in-style': 'warn',
      'astro/missing-client-only-directive-value': 'warn',
      ...jsxA11yPlugin.configs.recommended.rules,
    },
  },
];
