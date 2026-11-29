export default function robots() {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/dashboard', '/login', '/api/'] }],
    sitemap: 'https://svr.kluniversity.in/sitemap.xml',
  };
}
