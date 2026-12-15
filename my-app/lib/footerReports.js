export const FOOTER_REPORT_CATEGORIES = [
  {
    slug: 'consolidated-activity-reports',
    label: 'Consolidated Activity Reports',
    href: '/reports/consolidated-activity-reports',
    description:
      'Consolidated activity summaries and program documentation across adopted villages.',
  },
  {
    slug: 'impact-reports',
    label: 'Impact Reports',
    href: '/reports/impact-reports',
    description:
      'Outcome assessments and rural impact evaluation reports from Smart Village Revolution.',
  },
  {
    slug: 'village-profiles',
    label: 'Village Profiles',
    href: '/reports/village-profiles',
    description:
      'Baseline profiles, demographics, and development indicators of adopted villages.',
  },
  {
    slug: 'village-books',
    label: 'Village Books',
    href: '/reports/village-books',
    description:
      'Published village books and comprehensive documentation records for adopted villages.',
  },
  {
    slug: 'svr-policy',
    label: 'SVR Policy',
    href: '/reports/svr-policy',
    description:
      'Official Smart Village Revolution policy documents, frameworks, and guidelines.',
  },
];

export const FOOTER_REPORT_BY_SLUG = Object.fromEntries(
  FOOTER_REPORT_CATEGORIES.map(category => [category.slug, category])
);

export const VALID_FOOTER_REPORT_SLUGS = FOOTER_REPORT_CATEGORIES.map(c => c.slug);

// Normalize external report URLs (Drive, Canva, etc.) and reject unsafe schemes
export function normalizeReportUrl(value) {
  const trimmed = (value || '').trim();
  if (!trimmed) return null;
  const candidate =
    !/^https?:\/\//i.test(trimmed) && /^[a-z0-9.-]+\.[a-z]{2,}(\/|$|\?|#)/i.test(trimmed)
      ? `https://${trimmed}`
      : trimmed;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.href;
  } catch {
    return null;
  }
}

export function isValidReportLink(link) {
  if (typeof link !== 'string') return false;
  const trimmed = link.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/api/files/')) return true;
  return normalizeReportUrl(trimmed) !== null;
}

export function isSafeHref(link) {
  if (typeof link !== 'string') return false;
  const trimmed = link.trim();
  return trimmed.startsWith('/') || /^https?:\/\//i.test(trimmed);
}
