import { NextResponse } from 'next/server';
import { requireAuth } from '../../../../lib/auth';
import dbConnect from '../../../../lib/mongodb';
import FooterReport from '../../../../models/FooterReport';

export async function DELETE(request, { params }) {
  const denied = requireAuth(request);
  if (denied) return denied;

  try {
    const { id } = await params;
    await dbConnect();

    const deleted = await FooterReport.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ success: false, error: 'Report not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: {} }, { status: 200 });
  } catch (error) {
    console.error('Error deleting footer report:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete report' },
      { status: 400 }
    );
  }
}
