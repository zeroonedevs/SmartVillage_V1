import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { NextResponse } from 'next/server';
import { requireAuth } from '../../../../lib/auth';

const s3Client = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  },
});

export async function POST(request) {
  const denied = requireAuth(request);
  if (denied) return denied;
  try {
    const formData = await request.formData();
    const file = formData.get('file');
    const folder = formData.get('folder') || 'uploads';

    if (!file) {
      return NextResponse.json({ error: 'No file received' }, { status: 400 });
    }

    const MAX_BYTES = 10 * 1024 * 1024;
    if (typeof file === 'string' || file.size > MAX_BYTES) {
      return NextResponse.json({ error: 'File is too large (max 10MB)' }, { status: 413 });
    }

    const ALLOWED_TYPES = [
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif',
      'image/avif',
    ];
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    const extToType = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', avif: 'image/avif' };
    const contentType = ALLOWED_TYPES.includes(file.type) ? file.type : extToType[ext];
    if (!contentType) {
      return NextResponse.json({ error: 'Only PDF and image files are allowed' }, { status: 400 });
    }

    // Keep keys predictable and safe: letters, digits, dash, underscore, dot only
    const safeFolder = String(folder).replace(/[^a-zA-Z0-9_-]/g, '') || 'uploads';
    const safeName = file.name
      .replace(/\s+/g, '-')
      .replace(/[^a-zA-Z0-9._-]/g, '')
      .slice(-120) || `file.${ext || 'bin'}`;

    const buffer = Buffer.from(await file.arrayBuffer());
    const fileName = `${safeFolder}/${Date.now()}-${safeName}`;

    const command = new PutObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME,
      Key: fileName,
      Body: buffer,
      ContentType: contentType,
    });

    await s3Client.send(command);

    const fileUrl = `/api/files/${fileName}`;

    return NextResponse.json({ success: true, fileUrl });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json({ error: 'Upload failed. Please try again.' }, { status: 500 });
  }
}
