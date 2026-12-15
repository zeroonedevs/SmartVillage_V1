const BASE = 'https://svr.kluniversity.in';
const PAGES = [
  '',
  '/mission',
  '/objectives',
  '/organogram',
  '/staff',
  '/villages',
  '/activities',
  '/awards',
  '/gallery',
  '/news',
  '/GOP',
  '/reports/consolidated-activity-reports',
  '/reports/impact-reports',
  '/reports/village-profiles',
  '/reports/village-books',
  '/reports/svr-policy',
];

export default function sitemap() {
  const now = new Date();
  return PAGES.map(path => ({
    url: `${BASE}${path}`,
    lastModified: now,
    changeFrequency: path === '' || path === '/news' ? 'weekly' : 'monthly',
    priority: path === '' ? 1 : 0.7,
  }));
}
