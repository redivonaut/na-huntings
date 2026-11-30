import { defineConfig } from 'astro/config';

export default defineConfig({
  output: 'static',
  site: 'https://na-hunt.ing',
  build: { format: 'directory' },
  devToolbar: { enabled: false },
});
