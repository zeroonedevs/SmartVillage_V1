import { NextResponse } from 'next/server';
import { requireAuth } from '../../../lib/auth';
import dbConnect from '../../../lib/mongodb';
import FooterReport from '../../../models/FooterReport';
import { FOOTER_REPORT_BY_SLUG, isValidReportLink } from '../../../lib/footerReports';

export async function GET(request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');

    if (category && !FOOTER_REPORT_BY_SLUG[category]) {
      return NextResponse.json(
        { success: false, error: 'Invalid report category' },
        { status: 400 }
      );
    }

    const query = category ? { category } : {};
    const reports = await FooterReport.find(query).sort({ createdAt: -1 });
    return NextResponse.json({ success: true, data: reports }, { status: 200 });
  } catch (error) {
    console.error('Error fetching footer reports:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch reports' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  const denied = requireAuth(request);
  if (denied) return denied;

  try {
    const body = await request.json();
    const category = typeof body.category === 'string' ? body.category.trim() : '';
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const reportLink = typeof body.reportLink === 'string' ? body.reportLink.trim() : '';

    if (!FOOTER_REPORT_BY_SLUG[category]) {
      return NextResponse.json(
        { success: false, error: 'Please select a valid report category' },
        { status: 400 }
      );
    }

    if (!title) {
      return NextResponse.json(
        { success: false, error: 'Report title is required' },
        { status: 400 }
      );
    }

    if (!isValidReportLink(reportLink)) {
      return NextResponse.json(
        { success: false, error: 'Please provide a valid PDF upload or http/https report link' },
        { status: 400 }
      );
    }

    await dbConnect();
    const report = await FooterReport.create({ category, title, reportLink });

    return NextResponse.json({ success: true, data: report }, { status: 201 });
  } catch (error) {
    console.error('Error creating footer report:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to save report' },
      { status: 400 }
    );
  }
}
