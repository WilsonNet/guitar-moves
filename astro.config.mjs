// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

export default defineConfig({
  site: 'https://WilsonNet.github.io',
  // GitHub Pages serves the site under the repository name; the deploy workflow passes it in.
  base: process.env.BASE_PATH ?? '/wil-handbook',
  trailingSlash: 'always',
  integrations: [react()],
});
