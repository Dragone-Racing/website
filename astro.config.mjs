import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// PUBLIC_NOINDEX=true (site not approved yet): every page says noindex, so no sitemap either.
const noindex = process.env.PUBLIC_NOINDEX === 'true';

export default defineConfig({
  site: process.env.SITE_URL ?? 'https://dragoneracing.com',
  base: process.env.SITE_BASE ?? '/',
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: noindex ? [] : [sitemap({ filter: (page) => !page.endsWith('/it/') })],
});
