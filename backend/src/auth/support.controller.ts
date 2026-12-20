import { BadRequestException, Body, Controller, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import { DbService } from '../db/db.service';
import { MailerService } from './mailer.service';

const TOPICS = new Set(['issue', 'guidance', 'order', 'account', 'other']);
const recent = new Map<string, number[]>();

@Controller('support')
export class SupportController {
  constructor(private mailer: MailerService, private db: DbService) {}

  @Post('questions')
  async ask(@Body() body: Record<string, unknown>, @Req() req: Request) {
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim();
    const topic = String(body.topic || 'other').trim();
    const message = String(body.message || '').trim();

    if (name.length < 2 || name.length > 120) {
      throw new BadRequestException('Enter your name.');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 180) {
      throw new BadRequestException('Enter a valid email address.');
    }
    if (!TOPICS.has(topic)) {
      throw new BadRequestException('Choose a topic.');
    }
    if (message.length < 10 || message.length > 2000) {
      throw new BadRequestException('Write a question of at least 10 characters.');
    }

    const ip = req.ip || 'unknown';
    const now = Date.now();
    const hits = (recent.get(ip) || []).filter((time) => now - time < 60 * 60 * 1000);
    if (hits.length >= 5) {
      throw new BadRequestException('Too many questions. Please try again later.');
    }
    hits.push(now);
    recent.set(ip, hits);

    try {
      await this.mailer.sendSupportQuestion({ name, email, topic, message });
    } catch {
      throw new BadRequestException('We could not send your question. Please email us directly.');
    }

    return { ok: true };
  }

  @Post('subscribe')
  async subscribe(@Body() body: Record<string, unknown>) {
    const email = String(body.email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 180) {
      throw new BadRequestException('Enter a valid email address.');
    }

    await this.db.query(`
      CREATE TABLE IF NOT EXISTS newsletter_subscribers (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        email text UNIQUE NOT NULL,
        created_at timestamptz DEFAULT now()
      )
    `);
    const existing = await this.db.query(
      `SELECT id FROM newsletter_subscribers WHERE lower(email) = $1`,
      [email],
    );
    if (existing.rows.length > 0) {
      return { ok: true, already: true };
    }
    await this.db.query(`INSERT INTO newsletter_subscribers (email) VALUES ($1)`, [email]);
    try {
      await this.mailer.sendNewsletterWelcome(email);
    } catch {
      // The address is saved even if the welcome note cannot be sent.
    }
    return { ok: true, already: false };
  }
}
