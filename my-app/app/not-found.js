import Link from 'next/link';

export const metadata = { title: 'Page not found' };

export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 via-white to-amber-50 px-4">
      <div className="max-w-md text-center">
        <p className="text-sm font-semibold tracking-widest text-green-700 uppercase">Error 404</p>
        <h1 className="mt-3 text-4xl font-bold text-slate-900 sm:text-5xl">Page not found</h1>
        <p className="mt-4 text-base text-slate-600">
          The page you are looking for doesn&apos;t exist or may have been moved.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="rounded-full bg-green-700 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-green-700/20 transition hover:bg-green-800"
          >
            Back to home
          </Link>
          <Link
            href="/activities"
            className="rounded-full border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:border-green-600 hover:text-green-700"
          >
            View activities
          </Link>
        </div>
      </div>
    </main>
  );
}
