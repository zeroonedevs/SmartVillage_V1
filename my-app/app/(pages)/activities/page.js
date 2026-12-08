'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';

const LEGACY_2018_2022_YEARS = ['2018-2019', '2019-2020', '2020-2021', '2021-2022'];

const isSafeHref = link => {
  if (typeof link !== 'string') return false;
  const trimmed = link.trim();
  return trimmed.startsWith('/') || /^https?:\/\//i.test(trimmed);
};

// Compute Academic Year based on June-to-June rule in UTC to avoid timezone drift
const getAcademicYear = dateString => {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return '';
  const month = date.getUTCMonth() + 1;
  const year = date.getUTCFullYear();
  return month < 6 ? `${year - 1}-${year}` : `${year}-${year + 1}`;
};

// Format date as DD-MM-YYYY in UTC
const formatDate = dateString => {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-GB', { timeZone: 'UTC' }).replace(/\//g, '-');
};

function Page() {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedYear, setSelectedYear] = useState('');
  const eventsPerPage = 15;
  const [sortBy, setSortBy] = useState('date');
  const [sortOrder, setSortOrder] = useState('desc');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const year = params.get('year');
      if (year) {
        setSelectedYear(year);
      }
    }
  }, []);

  useEffect(() => {
    const fetchActivities = async () => {
      try {
        const response = await fetch('/api/dashboard/viewactivities');
        const data = await response.json();
        if (data.success) {
          setActivities(data.data);
        } else {
          console.error('Failed to fetch activities');
        }
      } catch (error) {
        console.error('Error fetching activities:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchActivities();
  }, []);

  const handleSort = column => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc');
    } else {
      setSortBy(column);
      setSortOrder('desc');
    }
    setCurrentPage(1);
  };

  const enhancedActivities = activities.map(event => ({
    ...event,
    ComputedYear: getAcademicYear(event.date) || event.year || '',
  }));

  const sortedData = [...enhancedActivities].sort((a, b) => {
    if (sortBy === 'date') {
      return sortOrder === 'asc'
        ? new Date(a.date) - new Date(b.date)
        : new Date(b.date) - new Date(a.date);
    }
    if (sortBy === 'studentsParticipated') {
      const numA = Number(a.studentsParticipated) || 0;
      const numB = Number(b.studentsParticipated) || 0;
      return sortOrder === 'asc' ? numA - numB : numB - numA;
    }
    const valA = a[sortBy] ? String(a[sortBy]) : '';
    const valB = b[sortBy] ? String(b[sortBy]) : '';
    return sortOrder === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
  });

  const isYearMatch = (event, selected) => {
    if (!selected) return true;
    if (event.ComputedYear === selected || event.year === selected) return true;
    if (selected === '2018-2022') {
      return (
        LEGACY_2018_2022_YEARS.includes(event.ComputedYear) ||
        LEGACY_2018_2022_YEARS.includes(event.year)
      );
    }
    return false;
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();

  // Filtered data based on selected academic year and search query
  const filteredData = sortedData.filter(event => {
    if (!isYearMatch(event, selectedYear)) return false;
    if (!normalizedQuery) return true;
    return [event.name, formatDate(event.date), event.ComputedYear, event.studentsParticipated]
      .filter(v => v !== undefined && v !== null)
      .some(value => String(value).toLowerCase().includes(normalizedQuery));
  });

  const totalEventsCount = filteredData.length;
  const totalStudentsCount = filteredData.reduce(
    (sum, activity) => sum + (Number(activity.studentsParticipated) || 0),
    0
  );

  const totalPages = Math.max(1, Math.ceil(filteredData.length / eventsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const indexOfLastEvent = safePage * eventsPerPage;
  const indexOfFirstEvent = indexOfLastEvent - eventsPerPage;
  const currentEvents = filteredData.slice(indexOfFirstEvent, indexOfLastEvent);

  const paginate = pageNumber => {
    setCurrentPage(Math.min(Math.max(1, pageNumber), totalPages));
  };

  // Extract unique academic years for the filter dropdown
  const yearSet = new Set(enhancedActivities.map(event => event.ComputedYear).filter(Boolean));
  yearSet.add('2018-2022');
  if (selectedYear) yearSet.add(selectedYear);

  const years = Array.from(yearSet).sort((a, b) => {
    const [startA = 0, endA = 0] = a.split('-').map(Number);
    const [startB = 0, endB = 0] = b.split('-').map(Number);
    if (endB !== endA) return endB - endA;
    return startA - startB;
  });

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20 text-gray-600">
        Loading activities...
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen bg-slate-50/50 py-4">
      <div className="w-[98%] max-w-7xl mx-auto px-2 sm:px-4">
        {/* Header Controls */}
        <search className="w-full mx-auto flex flex-col lg:flex-row justify-between items-stretch lg:items-center py-4 gap-4">
          {/* Search Box - Left */}
          <div className="w-full lg:w-72 relative">
            <label htmlFor="activity-search" className="sr-only">
              Search activities
            </label>
            <svg
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z"
              />
            </svg>
            <input
              id="activity-search"
              name="search"
              type="search"
              placeholder="Search activities..."
              value={searchQuery}
              onChange={e => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm transition focus:border-green-700 focus:outline-none focus:ring-2 focus:ring-green-600/20"
            />
          </div>

          {/* Title - Center */}
          <div className="flex-1 text-center">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Activities List</h1>
          </div>

          {/* Year Filter & Home Button - Right */}
          <div className="w-full lg:w-auto flex flex-wrap items-center justify-end gap-2.5">
            <div className="relative flex items-center rounded-lg border border-green-700/40 bg-white shadow-sm hover:border-green-700 focus-within:border-green-700 focus-within:ring-2 focus-within:ring-green-600/20 transition">
              <label
                htmlFor="year"
                className="flex items-center gap-1.5 pl-3 pr-2 py-2 text-xs font-semibold uppercase tracking-wide text-green-800 border-r border-slate-200 whitespace-nowrap select-none cursor-pointer"
              >
                <svg
                  className="h-4 w-4 text-green-700"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
                Year
              </label>
              <select
                id="year"
                name="year"
                value={selectedYear}
                onChange={e => {
                  setSelectedYear(e.target.value);
                  setCurrentPage(1);
                }}
                className="appearance-none bg-transparent text-slate-900 text-sm font-semibold pl-3 pr-9 py-2 cursor-pointer focus:outline-none min-w-[130px]"
              >
                <option value="" className="bg-white text-slate-900">
                  All Years
                </option>
                {years.map(year => (
                  <option key={year} value={year} className="bg-white text-slate-900">
                    {year}
                  </option>
                ))}
              </select>
              <svg
                className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-green-700"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                  clipRule="evenodd"
                />
              </svg>
            </div>

            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-lg bg-[#15803d] text-white px-4 py-2 text-sm font-semibold no-underline shadow-sm hover:bg-green-800 transition-colors whitespace-nowrap"
            >
              Back to Home
            </Link>
          </div>
        </search>

        {/* Table Area */}
        <div className="w-full overflow-x-auto rounded-lg border border-green-700 bg-white shadow-sm">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th
                  onClick={() => handleSort('date')}
                  className="bg-[#008000] text-white font-bold p-3 border border-green-700 w-[15%] cursor-pointer hover:bg-green-700 transition-colors select-none"
                >
                  Date {sortBy === 'date' ? (sortOrder === 'asc' ? '↑' : '↓') : ''}
                </th>
                <th
                  onClick={() => handleSort('name')}
                  className="bg-[#008000] text-white font-bold p-3 border border-green-700 w-[53%] text-left cursor-pointer hover:bg-green-700 transition-colors select-none"
                >
                  Name of the Activity{' '}
                  {sortBy === 'name' ? (sortOrder === 'asc' ? '↑' : '↓') : ''}
                </th>
                <th
                  onClick={() => handleSort('studentsParticipated')}
                  className="bg-[#008000] text-white font-bold p-3 border border-green-700 w-[20%] cursor-pointer hover:bg-green-700 transition-colors select-none"
                >
                  Number of Students
                  <br />
                  Participated{' '}
                  {sortBy === 'studentsParticipated' ? (sortOrder === 'asc' ? '↑' : '↓') : ''}
                </th>
                <th className="bg-[#008000] text-white font-bold p-3 border border-green-700 w-[12%]">
                  Report
                </th>
              </tr>
            </thead>
            <tbody>
              {currentEvents.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="border border-green-700 text-center py-10 px-4 text-slate-600"
                  >
                    <p className="font-medium">No activities found for the selected filter.</p>
                    {(selectedYear || searchQuery) && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedYear('');
                          setSearchQuery('');
                          setCurrentPage(1);
                        }}
                        className="mt-3 inline-flex items-center rounded-md border border-green-700 px-3 py-1.5 text-xs font-semibold text-green-800 hover:bg-green-50 transition-colors"
                      >
                        Clear filters
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                currentEvents.map((event, index) => (
                  <tr key={event._id || index} className="bg-white hover:bg-green-50/40">
                    <td className="border border-green-700 text-center font-medium p-2.5 text-slate-900 whitespace-nowrap">
                      {formatDate(event.date)}
                    </td>
                    <td className="border border-green-700 text-left font-medium p-2.5 text-slate-900">
                      {event.name}
                    </td>
                    <td className="border border-green-700 text-center font-medium p-2.5 text-slate-900">
                      {event.studentsParticipated}
                    </td>
                    <td className="border border-green-700 text-center font-medium p-2.5 text-slate-900 whitespace-nowrap">
                      {isSafeHref(event.reportLink) ? (
                        <a
                          href={event.reportLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-green-700 hover:text-green-900 hover:underline font-semibold"
                        >
                          View Report
                          <svg
                            className="h-3.5 w-3.5"
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            aria-hidden="true"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M14 3h7m0 0v7m0-7L10 14M5 7v12a2 2 0 002 2h10"
                            />
                          </svg>
                        </a>
                      ) : (
                        <span className="text-gray-400 italic">--</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Toolbar - Bottom Green Bar */}
        <div className="flex flex-wrap items-center gap-2 mt-4">
          <button
            type="button"
            onClick={() => paginate(safePage - 1)}
            disabled={safePage === 1}
            className="rounded-md bg-[#15803d] text-white px-4 py-2 text-sm font-medium disabled:opacity-50 hover:bg-green-800 transition-colors"
          >
            Prev
          </button>

          <div className="rounded-md bg-[#15803d] text-white px-4 py-2 text-sm font-medium">
            Page {safePage} of {totalPages}
          </div>

          <button
            type="button"
            onClick={() => paginate(safePage + 1)}
            disabled={safePage >= totalPages}
            className="rounded-md bg-[#15803d] text-white px-4 py-2 text-sm font-medium disabled:opacity-50 hover:bg-green-800 transition-colors"
          >
            Next
          </button>

          <div className="rounded-md bg-[#15803d] text-white px-4 py-2 text-sm font-medium">
            Events Count: {totalEventsCount}
          </div>

          <div className="rounded-md bg-[#15803d] text-white px-4 py-2 text-sm font-medium">
            Total Students: {totalStudentsCount}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Page;
