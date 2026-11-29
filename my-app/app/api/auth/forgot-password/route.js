import { NextResponse } from 'next/server';
import dbConnect from '../../../../lib/mongodb';
import User from '../../../../models/User';
import crypto from 'crypto';
import { sendResetEmail, isMailConfigured } from '../../../../lib/mail';
import { rateLimit, clientIp } from '../../../../lib/auth';

export async function POST(request) {
  try {
    if (!rateLimit(`forgot:${clientIp(request)}`, { limit: 5, windowMs: 60 * 60 * 1000 })) {
      return NextResponse.json(
        { success: false, message: 'Too many requests. Please try again later.' },
        { status: 429 }
      );
    }

    let { email } = await request.json();

    if (!email) {
      return NextResponse.json({ success: false, message: 'Email is required' }, { status: 400 });
    }

    email = email.toLowerCase().trim();

    if (!isMailConfigured()) {
      console.error('Forgot password: EMAIL_USER / EMAIL_PASS not set');
      return NextResponse.json(
        {
          success: false,
          message: 'Password reset email is not configured. Please contact the administrator.',
        },
        { status: 503 }
      );
    }

    await dbConnect();

    const user = await User.findOne({ email });

    if (!user) {
      return NextResponse.json({
        success: true,
        message: 'If an account exists, a reset code has been sent.',
      });
    }

    if (!user.email) {
      return NextResponse.json(
        { success: false, message: 'No email associated with this account. Please contact admin.' },
        { status: 400 }
      );
    }

    const resetToken = crypto.randomInt(100000, 1000000).toString();
    const resetTokenExpiry = new Date(Date.now() + 3600000);

    user.resetToken = resetToken;
    user.resetTokenExpiry = resetTokenExpiry;
    await user.save();

    try {
      await sendResetEmail(user.email, resetToken);
      return NextResponse.json({
        success: true,
        message: 'Reset code sent to your registered email.',
      });
    } catch (mailError) {
      console.error('Mail Error:', mailError?.message, mailError?.code, mailError?.response);
      return NextResponse.json(
        { success: false, message: 'Failed to send email. Please try again later.' },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('Forgot Password Error:', error);
    return NextResponse.json({ success: false, message: 'An error occurred' }, { status: 500 });
  }
}
