'use client';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  FOOTER_REPORT_CATEGORIES,
  FOOTER_REPORT_BY_SLUG,
  normalizeReportUrl,
  isSafeHref,
} from '../../../../lib/footerReports';

const parseJsonSafe = async res => {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    if (res.status === 413) return { error: 'File too large for the server. Use a smaller PDF.' };
    return { error: `Server error (${res.status}). Please try again.` };
  }
};

const MAX_PDF_BYTES = 10 * 1024 * 1024; // Matches /api/dashboard/upload 10MB limit

const FooterReportsTab = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState(null);
  const [filterCategory, setFilterCategory] = useState('all');

  const [category, setCategory] = useState(FOOTER_REPORT_CATEGORIES[0].slug);
  const [title, setTitle] = useState('');
  const [reportSource, setReportSource] = useState('file'); // 'file' | 'link'
  const [selectedFile, setSelectedFile] = useState(null);
  const [reportLinkInput, setReportLinkInput] = useState('');
  const router = useRouter();

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const response = await fetch('/api/footer-reports');
        if (response.status === 401) {
          router.push('/login');
          return;
        }
        const data = await response.json();
        if (data.success) {
          setReports(data.data);
        } else {
          throw new Error(data.error || 'Failed to fetch footer reports');
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchReports();
  }, [router]);

  const handleFileChange = e => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
      if (!isPdf) {
        toast.error('Only PDF files are allowed. Please select a PDF file.');
        e.target.value = '';
        setSelectedFile(null);
        return;
      }
      if (file.size > MAX_PDF_BYTES) {
        toast.error('File size exceeds 10MB. Please choose a smaller PDF or use a link.');
        e.target.value = '';
        setSelectedFile(null);
        return;
      }
      setSelectedFile(file);
    }
  };

  const handleSubmit = async e => {
    e.preventDefault();
    setUploading(true);
    setError(null);

    try {
      const trimmedTitle = title.trim();
      if (!trimmedTitle) {
        throw new Error('Report title is required.');
      }

      let resolvedLink = '';
      if (reportSource === 'file') {
        if (!selectedFile) {
          throw new Error('Please upload a PDF file or switch to Upload File Link.');
        }
        const uploadPayload = new FormData();
        uploadPayload.append('file', selectedFile);
        uploadPayload.append('folder', 'footer-reports');

        const uploadRes = await fetch('/api/dashboard/upload', {
          method: 'POST',
          body: uploadPayload,
        });
        const uploadData = await parseJsonSafe(uploadRes);
        if (!uploadRes.ok) {
          throw new Error(uploadData.error || 'PDF upload failed');
        }
        resolvedLink = uploadData.fileUrl;
      } else {
        const normalizedUrl = normalizeReportUrl(reportLinkInput);
        if (!normalizedUrl) {
          throw new Error(
            'Please enter a valid report URL starting with https:// (e.g. Google Drive or Canva link).'
          );
        }
        resolvedLink = normalizedUrl;
      }

      const saveRes = await fetch('/api/footer-reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category,
          title: trimmedTitle,
          reportLink: resolvedLink,
        }),
      });
      const saveData = await parseJsonSafe(saveRes);
      if (!saveRes.ok || !saveData.success) {
        throw new Error(saveData.error || 'Could not save report');
      }

      setReports(prev => [saveData.data, ...prev]);
      setTitle('');
      setSelectedFile(null);
      setReportLinkInput('');
      const input = document.getElementById('footer-report-upload');
      if (input) input.value = '';
      toast.success('Footer report added successfully!');
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async id => {
    if (!confirm('Are you sure you want to delete this report?')) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/footer-reports/${id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        setReports(prev => prev.filter(r => r._id !== id));
        toast.success('Report deleted');
      } else {
        toast.error(data.error || 'Failed to delete report');
      }
    } catch {
      toast.error('Error deleting report');
    } finally {
      setDeletingId(null);
    }
  };

  const filteredReports =
    filterCategory === 'all'
      ? reports
      : reports.filter(report => report.category === filterCategory);

  return (
    <div className="space-y-8">
      {/* Add Footer Report Form */}
      <div className="dash-panel p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-green-50 rounded-lg text-green-600">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
          </div>
          <div>
            <h3 className="text-xl font-bold text-gray-800">Add Footer Report</h3>
            <p className="text-sm text-gray-500">
              Upload a PDF or paste a link for Consolidated Activity Reports, Impact Reports,
              Village Profiles, Village Books, or SVR Policy
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label
                htmlFor="footer-report-category"
                className="block text-sm font-semibold text-gray-700 mb-1"
              >
                Report Section
              </label>
              <select
                id="footer-report-category"
                name="category"
                value={category}
                onChange={e => setCategory(e.target.value)}
                className="block w-full rounded-lg border-gray-300 bg-gray-50 p-2.5 text-sm focus:bg-white focus:border-green-500 focus:ring-green-500 border transition-colors"
                required
              >
                {FOOTER_REPORT_CATEGORIES.map(item => (
                  <option key={item.slug} value={item.slug}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="footer-report-title"
                className="block text-sm font-semibold text-gray-700 mb-1"
              >
                Report Title
              </label>
              <input
                id="footer-report-title"
                name="title"
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                className="block w-full rounded-lg border-gray-300 bg-gray-50 p-2.5 text-sm focus:bg-white focus:border-green-500 focus:ring-green-500 border transition-colors"
                placeholder="e.g. Consolidated Activity Report 2025-26"
                required
              />
            </div>

            <div className="md:col-span-2 space-y-3">
              <fieldset>
                <legend className="block text-sm font-semibold text-gray-700 mb-2">
                  Report File or Link
                </legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                  <label
                    htmlFor="footer-source-file"
                    className={`flex items-center gap-3 rounded-xl border p-3 cursor-pointer transition-all ${
                      reportSource === 'file'
                        ? 'border-green-600 bg-green-50/70 ring-1 ring-green-600'
                        : 'border-gray-200 bg-white hover:border-gray-300'
                    }`}
                  >
                    <input
                      id="footer-source-file"
                      type="radio"
                      name="footerReportSource"
                      value="file"
                      checked={reportSource === 'file'}
                      onChange={() => {
                        setReportSource('file');
                        setError(null);
                      }}
                      className="h-4 w-4 accent-green-600"
                    />
                    <div>
                      <div className="text-sm font-semibold text-gray-900">Upload PDF File</div>
                      <div className="text-xs text-gray-500">PDF only, Max 10MB</div>
                    </div>
                  </label>

                  <label
                    htmlFor="footer-source-link"
                    className={`flex items-center gap-3 rounded-xl border p-3 cursor-pointer transition-all ${
                      reportSource === 'link'
                        ? 'border-green-600 bg-green-50/70 ring-1 ring-green-600'
                        : 'border-gray-200 bg-white hover:border-gray-300'
                    }`}
                  >
                    <input
                      id="footer-source-link"
                      type="radio"
                      name="footerReportSource"
                      value="link"
                      checked={reportSource === 'link'}
                      onChange={() => {
                        setReportSource('link');
                        setError(null);
                      }}
                      className="h-4 w-4 accent-green-600"
                    />
                    <div>
                      <div className="text-sm font-semibold text-gray-900">Upload File Link</div>
                      <div className="text-xs text-gray-500">Google Drive, Canva, or web URL</div>
                    </div>
                  </label>
                </div>
              </fieldset>

              {reportSource === 'file' ? (
                <div>
                  <label
                    htmlFor="footer-report-upload"
                    className="block text-sm font-semibold text-gray-700 mb-2"
                  >
                    Report File (PDF only, Max 10MB)
                  </label>
                  <label
                    htmlFor="footer-report-upload"
                    className="flex flex-col items-center justify-center w-full h-32 border-2 border-gray-300 border-dashed rounded-xl cursor-pointer bg-gray-50 hover:bg-gray-100 hover:border-green-400 transition-all"
                  >
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                      {selectedFile ? (
                        <>
                          <p className="mb-1 text-sm text-gray-700 font-semibold">
                            {selectedFile.name}
                          </p>
                          <p className="text-xs text-gray-400">
                            {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                          </p>
                        </>
                      ) : (
                        <>
                          <p className="mb-1 text-sm text-gray-500">
                            <span className="font-semibold text-green-600">
                              Click to upload PDF report
                            </span>
                          </p>
                          <p className="text-xs text-gray-400">PDF files only, maximum 10MB</p>
                        </>
                      )}
                    </div>
                    <input
                      id="footer-report-upload"
                      name="reportFile"
                      type="file"
                      accept="application/pdf"
                      className="sr-only"
                      onChange={handleFileChange}
                      required={reportSource === 'file'}
                    />
                  </label>
                </div>
              ) : (
                <div>
                  <label
                    htmlFor="footer-report-link"
                    className="block text-sm font-semibold text-gray-700 mb-1"
                  >
                    Report File Link (Google Drive, Canva, etc.)
                  </label>
                  <input
                    id="footer-report-link"
                    name="reportLink"
                    type="url"
                    inputMode="url"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    aria-describedby="footer-report-link-help"
                    value={reportLinkInput}
                    onChange={e => setReportLinkInput(e.target.value)}
                    placeholder="https://drive.google.com/file/d/... or https://www.canva.com/design/..."
                    className="block w-full rounded-lg border-gray-300 bg-gray-50 p-2.5 text-sm focus:bg-white focus:border-green-500 focus:ring-green-500 border transition-colors"
                    required={reportSource === 'link'}
                  />
                  <p id="footer-report-link-help" className="mt-1.5 text-xs text-gray-500">
                    Make sure link access is set to &ldquo;Anyone with the link&rdquo; so visitors
                    can open it from the report page.
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={uploading}
              className={`w-full md:w-auto md:min-w-[200px] flex justify-center items-center py-3 px-6 border border-transparent rounded-xl shadow-md text-sm font-bold text-white transition-all ${
                uploading
                  ? 'bg-gray-400 cursor-not-allowed shadow-none'
                  : 'bg-green-600 hover:bg-green-700'
              }`}
            >
              {uploading ? 'Saving...' : 'Publish Report'}
            </button>
          </div>

          {error && (
            <p className="text-red-500 text-sm mt-2 text-center bg-red-50 py-2 rounded">{error}</p>
          )}
        </form>
      </div>

      {/* Shareable Page URLs */}
      <div className="dash-panel p-5">
        <h3 className="text-sm font-semibold text-gray-800 mb-3">Public Report Pages</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
          {FOOTER_REPORT_CATEGORIES.map(item => (
            <Link
              key={item.slug}
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-2 rounded-lg border border-gray-200 px-3.5 py-2.5 text-sm font-medium text-gray-800 hover:border-green-600 hover:bg-green-50/50 transition-colors no-underline"
            >
              <span className="truncate">{item.label}</span>
              <span className="text-xs font-semibold text-green-700 shrink-0">Open ↗</span>
            </Link>
          ))}
        </div>
      </div>

      {/* Reports List */}
      <div className="dash-panel overflow-hidden">
        <div className="dash-panel-head flex-wrap gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Uploaded Footer Reports</h3>
            <p className="text-sm text-gray-500">
              Manage reports displayed across the {FOOTER_REPORT_CATEGORIES.length} pages
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFilterCategory('all')}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                filterCategory === 'all'
                  ? 'bg-green-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              All ({reports.length})
            </button>
            {FOOTER_REPORT_CATEGORIES.map(item => {
              const count = reports.filter(r => r.category === item.slug).length;
              return (
                <button
                  key={item.slug}
                  type="button"
                  onClick={() => setFilterCategory(item.slug)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                    filterCategory === item.slug
                      ? 'bg-green-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {item.label} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-gray-500">Loading footer reports...</div>
        ) : filteredReports.length === 0 ? (
          <div className="p-12 text-center text-gray-500">No reports added yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Title
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Section
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Added
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Report
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {filteredReports.map(report => {
                  const catInfo = FOOTER_REPORT_BY_SLUG[report.category];
                  return (
                    <tr key={report._id} className="hover:bg-gray-50/80 transition-colors">
                      <td className="px-6 py-4 text-sm font-bold text-gray-900">{report.title}</td>
                      <td className="px-6 py-4 text-sm">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-50 text-green-800 border border-green-200">
                          {catInfo ? catInfo.label : report.category}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {report.createdAt
                          ? new Date(report.createdAt).toLocaleDateString('en-GB', {
                              timeZone: 'UTC',
                            })
                          : '--'}
                      </td>
                      <td className="px-6 py-4 text-sm">
                        {isSafeHref(report.reportLink) ? (
                          <a
                            href={report.reportLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-green-600 hover:text-green-800 font-medium hover:underline"
                          >
                            View Report ↗
                          </a>
                        ) : (
                          <span className="text-gray-400 italic">Invalid link</span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <button
                          type="button"
                          onClick={() => handleDelete(report._id)}
                          disabled={deletingId === report._id}
                          className="text-red-500 hover:text-red-700 p-2 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete Report"
                        >
                          {deletingId === report._id ? 'Deleting...' : 'Delete'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default FooterReportsTab;
