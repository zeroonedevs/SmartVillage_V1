'use client';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { FaSearch, FaFilePdf, FaExternalLinkAlt, FaShareAlt, FaCheck } from 'react-icons/fa';
import Footer from '../SmallFooter/footer';
import {
  FOOTER_REPORT_CATEGORIES,
  FOOTER_REPORT_BY_SLUG,
  isSafeHref,
} from '../../../lib/footerReports';

export default function FooterReportPage({ categorySlug }) {
  const category = FOOTER_REPORT_BY_SLUG[categorySlug] || FOOTER_REPORT_CATEGORIES[0];
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const res = await fetch(
          `/api/footer-reports?category=${encodeURIComponent(category.slug)}`
        );
        if (!res.ok) throw new Error('Failed to load reports');
        const data = await res.json();
        if (data.success) {
          setReports(data.data || []);
        } else {
          throw new Error(data.error || 'Failed to load reports');
        }
      } catch (err) {
        console.error('Error fetching footer reports:', err);
        setError('Unable to load reports right now. Please try again later.');
      } finally {
        setLoading(false);
      }
    };
    fetchReports();
  }, [category.slug]);

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard permissions are blocked
    }
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredReports = normalizedQuery
    ? reports.filter(report => report.title.toLowerCase().includes(normalizedQuery))
    : reports;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50/40 font-sans selection:bg-gray-200 selection:text-[#008000]">
      {/* Hero Header */}
      <div className="bg-[#008000] text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10" />
        <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-white/20 rounded-full mix-blend-multiply filter blur-3xl opacity-20" />
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-orange-400 rounded-full mix-blend-multiply filter blur-3xl opacity-20" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 relative z-10">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-8">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-widest text-orange-300 mb-2">
                Smart Village Revolution Reports
              </p>
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight mb-3 text-white">
                {category.label}
              </h1>
              <p className="text-base sm:text-lg text-white/90 max-w-xl leading-relaxed">
                {category.description}
              </p>
            </div>

            <search className="w-full md:w-auto min-w-[280px] sm:min-w-[320px]">
              <label htmlFor="report-search" className="sr-only">
                Search {category.label}
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <FaSearch className="h-4 w-4 text-gray-300" aria-hidden="true" />
                </div>
                <input
                  id="report-search"
                  name="search"
                  type="search"
                  className="block w-full pl-11 pr-4 py-3.5 bg-white/10 border border-white/25 rounded-lg text-white placeholder-gray-200 focus:outline-none focus:bg-white/20 focus:ring-2 focus:ring-orange-400 focus:border-transparent text-sm backdrop-blur-md transition-all"
                  placeholder={`Search ${category.label.toLowerCase()}...`}
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                />
              </div>
            </search>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-20 pb-16">
        {/* Breadcrumb + Share */}
        <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
          <div className="bg-white p-1 rounded-xl shadow-md border border-gray-100 inline-flex items-center">
            <Link
              href="/"
              className="px-5 py-2 rounded-lg text-gray-600 font-medium hover:bg-gray-50 transition-colors text-sm no-underline"
            >
              Home
            </Link>
            <span className="px-5 py-2 rounded-lg bg-green-50 text-[#008000] font-semibold text-sm">
              {category.label}
            </span>
          </div>

          <button
            type="button"
            onClick={handleCopyShareLink}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-md border border-gray-100 hover:border-green-600 hover:text-green-700 transition-colors"
          >
            {copied ? (
              <>
                <FaCheck className="h-3.5 w-3.5 text-green-600" aria-hidden="true" />
                <span>Link Copied</span>
              </>
            ) : (
              <>
                <FaShareAlt className="h-3.5 w-3.5 text-green-700" aria-hidden="true" />
                <span>Copy Page Link</span>
              </>
            )}
          </button>
        </div>

        {/* Category Switcher */}
        <nav
          aria-label="Report categories"
          className="flex flex-wrap gap-2 mb-8"
        >
          {FOOTER_REPORT_CATEGORIES.map(item => {
            const active = item.slug === category.slug;
            return (
              <Link
                key={item.slug}
                href={item.href}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors no-underline border ${
                  active
                    ? 'bg-[#008000] text-white border-[#008000] shadow-sm'
                    : 'bg-white text-slate-700 border-gray-200 hover:border-green-600 hover:text-green-800'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Reports List */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div
                key={i}
                className="h-24 bg-white rounded-2xl animate-pulse border border-gray-200 shadow-sm"
              />
            ))}
          </div>
        ) : error ? (
          <div className="bg-white rounded-2xl shadow-md border border-red-100 p-10 text-center max-w-lg mx-auto">
            <h2 className="text-xl font-bold text-gray-800 mb-2">Unable to Load Reports</h2>
            <p className="text-sm text-gray-500">{error}</p>
          </div>
        ) : filteredReports.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-12 text-center">
            <FaFilePdf className="mx-auto h-10 w-10 text-gray-300 mb-3" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-gray-800">
              {searchQuery ? 'No matching reports found' : `No ${category.label} published yet`}
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              {searchQuery
                ? 'Try clearing your search filter.'
                : 'Reports uploaded from the admin dashboard will appear here.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredReports.map(report => {
              const isExternal = /^https?:\/\//i.test(report.reportLink || '');
              return (
                <article
                  key={report._id}
                  className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm hover:shadow-md hover:border-green-600/50 transition-all flex items-center justify-between gap-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="inline-flex items-center gap-1 rounded-md bg-green-50 px-2 py-0.5 text-xs font-semibold text-green-800 border border-green-200">
                        {isExternal ? 'External Link' : 'PDF Document'}
                      </span>
                      {report.createdAt && (
                        <span className="text-xs text-gray-500">
                          {new Date(report.createdAt).toLocaleDateString('en-GB', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            timeZone: 'UTC',
                          })}
                        </span>
                      )}
                    </div>
                    <h2 className="text-base sm:text-lg font-bold text-slate-900 break-words">
                      {report.title}
                    </h2>
                  </div>

                  {isSafeHref(report.reportLink) ? (
                    <a
                      href={report.reportLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 inline-flex items-center gap-2 rounded-xl bg-[#008000] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-green-800 transition-colors no-underline"
                    >
                      <span>View Report</span>
                      <FaExternalLinkAlt className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="text-xs text-gray-400 italic shrink-0">Unavailable</span>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </main>

      <div className="mt-auto border-t border-gray-200">
        <Footer />
      </div>
    </div>
  );
}
