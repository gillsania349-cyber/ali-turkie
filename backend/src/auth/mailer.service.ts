import { Injectable, Logger } from '@nestjs/common';
import nodemailer from 'nodemailer';

@Injectable()
export class MailerService {
  private readonly logger = new Logger(MailerService.name);

  private transport() {
    const user = process.env.SMTP_USER || '';
    const pass = String(process.env.SMTP_PASS || '').replace(/\s+/g, '');
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: Number(process.env.SMTP_PORT || 587),
      secure: false,
      auth: { user, pass },
    });
  }

  /** True when either Brevo (HTTP API) or SMTP is set up. */
  private configured() {
    return Boolean(process.env.BREVO_API_KEY || process.env.SMTP_USER);
  }

  private fromAddress() {
    const user = process.env.SMTP_USER || process.env.BREVO_SENDER_EMAIL || '';
    return process.env.SMTP_FROM || `Gedikpascha <${user}>`;
  }

  /**
   * Sends one email. Uses Brevo's HTTPS API when BREVO_API_KEY is set (works on hosts
   * such as Render's free plan, which block SMTP ports); otherwise SMTP.
   */
  private async send(mail: { from: string; to: string; replyTo?: string; subject: string; text: string; html: string }) {
    const apiKey = process.env.BREVO_API_KEY;
    if (!apiKey) {
      await this.transport().sendMail(mail);
      return;
    }
    // A Brevo SMTP key (xsmtpsib-…) only works over Brevo's SMTP relay, not the HTTP API.
    // Needs an open SMTP port, so on Render's free plan use an API key (xkeysib-…) instead.
    if (apiKey.startsWith('xsmtpsib-')) {
      const name = mail.from.match(/^\s*(.*?)\s*</)?.[1]?.replace(/^"|"$/g, '') || 'Gedikpascha';
      const senderEmail = process.env.BREVO_SENDER_EMAIL;
      await nodemailer
        .createTransport({
          host: 'smtp-relay.brevo.com',
          port: 587,
          secure: false,
          auth: { user: process.env.BREVO_SMTP_LOGIN || '', pass: apiKey },
        })
        .sendMail({ ...mail, from: senderEmail ? `${name} <${senderEmail}>` : mail.from });
      return;
    }
    const parse = (value: string): { name?: string; email: string } => {
      const m = value.match(/^\s*(.*?)\s*<([^>]+)>\s*$/);
      return m ? { name: m[1].replace(/^"|"$/g, '') || undefined, email: m[2].trim() } : { email: value.trim() };
    };
    const sender = process.env.BREVO_SENDER_EMAIL
      ? { name: parse(mail.from).name || 'Gedikpascha', email: process.env.BREVO_SENDER_EMAIL }
      : parse(mail.from);
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': apiKey, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        sender,
        to: [{ email: mail.to }],
        ...(mail.replyTo ? { replyTo: { email: mail.replyTo } } : {}),
        subject: mail.subject,
        htmlContent: mail.html,
        textContent: mail.text,
      }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      this.logger.error(`Brevo send failed (${res.status}): ${body.slice(0, 300)}`);
      throw new Error(`Brevo send failed (${res.status})`);
    }
  }

  async sendOtp(email: string, code: string, purpose: 'signup' | 'reset') {
    const from = this.fromAddress();
    const subject = purpose === 'signup'
      ? 'Your Gedikpascha verification code'
      : 'Your Gedikpascha password reset code';
    const intro = purpose === 'signup'
      ? 'Use this code to verify your Gedikpascha account. You will be signed in after it is accepted.'
      : 'Use this code to reset your Gedikpascha password.';
    await this.send({
      from,
      to: email,
      subject,
      text: `${intro}\n\n${code}\n\nThis code expires in 10 minutes.`,
      html: `<p>${intro}</p><p style="font-size:28px;font-weight:700;letter-spacing:8px">${code}</p><p>This code expires in 10 minutes.</p>`,
    });
    this.logger.log(`Sent ${purpose} code to ${email}`);
  }

  async sendSupportQuestion(input: {
    name: string;
    email: string;
    topic: string;
    message: string;
  }) {
    const from = this.fromAddress();
    const inbox = process.env.SUPPORT_INBOX || process.env.SMTP_USER || process.env.BREVO_SENDER_EMAIL || '';
    if (!inbox) {
      throw new Error('Support inbox is not configured');
    }
    const topicLabel = input.topic.replace(/-/g, ' ');
    await this.send({
      from,
      to: inbox,
      replyTo: input.email,
      subject: `Wholesale question: ${topicLabel} — ${input.name}`,
      text: `Name: ${input.name}\nEmail: ${input.email}\nTopic: ${topicLabel}\n\n${input.message}`,
      html: `<p><b>Name:</b> ${escapeHtml(input.name)}<br><b>Email:</b> ${escapeHtml(input.email)}<br><b>Topic:</b> ${escapeHtml(topicLabel)}</p><p>${escapeHtml(input.message).replace(/\n/g, '<br>')}</p>`,
    });
    this.logger.log(`Support question from ${input.email} (${input.topic})`);
  }

  /**
   * Order notifications (buyer confirmation, seller alert, status updates).
   * Best effort: a mail problem must never break checkout or fulfilment.
   */
  async sendOrderEmail(input: {
    to: string | null | undefined;
    subject: string;
    heading: string;
    intro: string;
    rows?: Array<[string, string]>;
    ctaLabel?: string;
    ctaUrl?: string;
  }) {
    if (!this.configured() || !input.to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.to)) return;
    const from = this.fromAddress();
    const rows = input.rows || [];
    const table = rows.length
      ? `<table style="border-collapse:collapse;width:100%;margin:16px 0">${rows
          .map(
            ([k, v]) =>
              `<tr><td style="padding:8px 0;border-bottom:1px solid #eee;color:#64748b">${escapeHtml(k)}</td><td style="padding:8px 0;border-bottom:1px solid #eee;text-align:right;font-weight:600">${escapeHtml(v)}</td></tr>`,
          )
          .join('')}</table>`
      : '';
    const cta = input.ctaUrl
      ? `<p><a href="${escapeHtml(input.ctaUrl)}" style="display:inline-block;background:#0f172a;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:600">${escapeHtml(input.ctaLabel || 'Open')}</a></p>`
      : '';
    const text = [input.heading, '', input.intro, '', ...rows.map(([k, v]) => `${k}: ${v}`)];
    if (input.ctaUrl) text.push('', `${input.ctaLabel || 'Open'}: ${input.ctaUrl}`);
    try {
      await this.send({
        from,
        to: input.to,
        subject: input.subject,
        text: text.join('\n'),
        html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#0f172a"><h2 style="margin:0 0 8px">${escapeHtml(input.heading)}</h2><p style="color:#475569">${escapeHtml(input.intro)}</p>${table}${cta}<p style="color:#94a3b8;font-size:12px">Gedikpaşa marketplace</p></div>`,
      });
      this.logger.log(`Order email "${input.subject}" sent to ${input.to}`);
    } catch (err) {
      this.logger.warn(`Order email to ${input.to} failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  async sendNewsletterWelcome(email: string) {
    if (!this.configured()) return;
    const from = this.fromAddress();
    await this.send({
      from,
      to: email,
      subject: 'You are subscribed to Gedikpaşa news',
      text: 'Thanks for subscribing. We will send wholesale news, new arrivals, and offers to this address.',
      html: '<p>Thanks for subscribing.</p><p>We will send wholesale news, new arrivals, and offers to this address.</p>',
    });
    this.logger.log(`Newsletter welcome sent to ${email}`);
  }
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
