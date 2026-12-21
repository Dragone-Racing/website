import type { APIRoute } from 'astro';
import { withBase } from '../lib/url';

export const GET: APIRoute = ({ site }) => {
  const lines = ['User-agent: *', 'Allow: /'];
  // While the site says noindex there is no sitemap to point to.
  if (import.meta.env.PUBLIC_NOINDEX !== 'true') {
    lines.push(`Sitemap: ${new URL(withBase('sitemap-index.xml', import.meta.env.BASE_URL), site).href}`);
  }
  return new Response(`${lines.join('\n')}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
