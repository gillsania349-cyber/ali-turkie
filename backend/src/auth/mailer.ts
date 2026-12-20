import nodemailer from 'nodemailer';

export async function sendOtpEmail(to: string, code: string, purpose: 'signup' | 'reset') {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!user || !pass) {
    throw new Error('Email is not configured');
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT || 465),
    secure: String(process.env.SMTP_SECURE || 'true') !== 'false',
    auth: { user, pass },
  });

  const subject = purpose === 'signup' ? 'Your Gedikpascha verification code' : 'Your Gedikpascha password reset code';
  const intro =
    purpose === 'signup'
      ? 'Use this code to verify your Gedikpascha account.'
      : 'Use this code to reset your Gedikpascha password.';

  await transporter.sendMail({
    from: process.env.SMTP_FROM || user,
    to,
    subject,
    text: `${intro}\n\n${code}\n\nThis code expires in 10 minutes. If you did not request it, you can ignore this email.`,
    html: `
      <div style="font-family:Inter,Arial,sans-serif;color:#181022;max-width:480px">
        <p style="font-size:16px;font-weight:700;margin:0 0 8px">Gedikpascha</p>
        <p style="font-size:14px;line-height:1.5;color:#241a33">${intro}</p>
        <p style="font-size:32px;letter-spacing:8px;font-weight:800;margin:20px 0">${code}</p>
        <p style="font-size:13px;color:#645a70">This code expires in 10 minutes. If you did not request it, you can ignore this email.</p>
      </div>
    `,
  });
}
