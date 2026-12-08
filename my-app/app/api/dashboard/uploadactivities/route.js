import { NextResponse } from 'next/server';
import { requireAuth } from '../../../../lib/auth';
import dbConnect from '../../../../lib/mongodb';
import Activity from '../../../../models/Activity';

function isValidReportLink(link) {
  if (typeof link !== 'string') return false;
  const trimmed = link.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/api/files/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function getAcademicYearFromDate(date) {
  const month = date.getUTCMonth() + 1;
  const yr = date.getUTCFullYear();
  return month < 6 ? `${yr - 1}-${yr}` : `${yr}-${yr + 1}`;
}

export async function POST(request) {
  const denied = requireAuth(request);
  if (denied) return denied;
  await dbConnect();

  try {
    const body = await request.json();
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (!name) {
      return NextResponse.json({ success: false, error: 'Activity name is required' }, { status: 400 });
    }

    const date = new Date(body.date);
    if (isNaN(date.getTime())) {
      return NextResponse.json({ success: false, error: 'Invalid date' }, { status: 400 });
    }

    const studentsParticipated = Number(body.studentsParticipated);
    if (!Number.isFinite(studentsParticipated) || studentsParticipated < 0) {
      return NextResponse.json(
        { success: false, error: 'Students participated must be a valid non-negative number' },
        { status: 400 }
      );
    }

    const reportLink = typeof body.reportLink === 'string' ? body.reportLink.trim() : '';
    if (!isValidReportLink(reportLink)) {
      return NextResponse.json(
        { success: false, error: 'Please provide a valid PDF upload or http/https report link' },
        { status: 400 }
      );
    }

    const activity = await Activity.create({
      name,
      date,
      studentsParticipated,
      reportLink,
      domain: body.domain,
      year: body.year || getAcademicYearFromDate(date),
    });

    return NextResponse.json({ success: true, data: activity }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
