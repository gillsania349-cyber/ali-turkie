import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomBytes, randomInt } from 'crypto';
import * as bcrypt from 'bcryptjs';
import { DbService } from '../db/db.service';
import { MailerService } from './mailer.service';

@Injectable()
export class AuthService {
  constructor(
    private db: DbService,
    private jwt: JwtService,
    private mailer: MailerService,
  ) {}

  private emailVerificationRequired() {
    return String(process.env.REQUIRE_EMAIL_VERIFICATION || '').toLowerCase() === 'true';
  }

  private adminEmailSet(): Set<string> {
    const raw = process.env.ADMIN_EMAILS || '';
    return new Set(
      raw
        .split(',')
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean),
    );
  }

  private async ensureConfiguredAdmin(row: any) {
    const email = String(row.email || '').trim().toLowerCase();
    const configured = Boolean(email) && this.adminEmailSet().has(email);
    if (!configured) return row;
    if (row.is_admin === true && (row.account_status || 'approved') === 'approved') return row;
    const updated = await this.db.query(
      `UPDATE local_accounts SET is_admin = true, account_status = 'approved', rejection_reason = NULL WHERE id = $1 RETURNING *`,
      [row.id],
    );
    return updated.rows[0] || row;
  }

  private assertCanSignIn(row: any) {
    const status = row.account_status || 'approved';
    if (status === 'pending') {
      throw new UnauthorizedException('Verify the 6-digit code sent to your email before signing in.');
    }
    if (status === 'rejected') {
      const reason = String(row.rejection_reason || '').trim();
      throw new UnauthorizedException(
        reason ? `Your account was not approved. ${reason}` : 'Your account was not approved.',
      );
    }
    if (status === 'blocked') {
      const reason = String(row.rejection_reason || '').trim();
      throw new UnauthorizedException(
        reason ? `Your account is blocked. ${reason}` : 'Your account is blocked. Contact support.',
      );
    }
  }

  private publicUser(row: any) {
    return {
      id: row.id,
      email: row.email,
      user_metadata: {
        full_name: row.full_name,
        display_name: row.full_name,
        fullName: row.full_name,
        isAdmin: row.is_admin === true,
        role: row.is_admin ? 'admin' : 'user',
      },
    };
  }

  private async issue(row: any) {
    const access_token = this.jwt.sign({
      sub: row.id,
      email: row.email,
      isAdmin: row.is_admin === true,
      name: row.full_name,
    });
    const refresh_token = randomBytes(32).toString('hex');
    await this.db.query(
      `INSERT INTO refresh_tokens (account_id, token, expires_at) VALUES ($1, $2, now() + interval '30 days')`,
      [row.id, refresh_token],
    );
    return { access_token, refresh_token, user: this.publicUser(row) };
  }

  async signup(fullName: string, email: string, password: string) {
    const existing = await this.db.query(`SELECT id FROM local_accounts WHERE lower(email)=lower($1)`, [email]);
    if (existing.rows[0]) {
      throw new UnauthorizedException('An account with this email already exists.');
    }
    const password_hash = await bcrypt.hash(password, 10);
    const isAdmin = this.adminEmailSet().has(email.trim().toLowerCase());
    // Email codes are off unless REQUIRE_EMAIL_VERIFICATION=true: new users are signed in straight away.
    const verify = this.emailVerificationRequired() && !isAdmin;
    const accountStatus = verify ? 'pending' : 'approved';
    // Someone from the old system signing up again keeps their old id (and with it their data).
    const imported = await this.db
      .query(`SELECT id FROM users WHERE lower(email) = lower($1) LIMIT 1`, [email.trim()])
      .catch(() => ({ rows: [] as any[] }));
    const inserted = await this.db.query(
      `INSERT INTO local_accounts (id, email, password_hash, full_name, is_admin, account_status)
       VALUES (coalesce($6::uuid, gen_random_uuid()), $1, $2, $3, $4, $5) RETURNING *`,
      [email.trim(), password_hash, fullName, isAdmin, accountStatus, imported.rows[0]?.id ?? null],
    );
    if (verify) {
      try {
        await this.issueOtp(email.trim(), 'signup');
      } catch (error) {
        await this.db.query(`DELETE FROM local_accounts WHERE id = $1`, [inserted.rows[0].id]);
        throw error;
      }
      return {
        otpRequired: true,
        email: inserted.rows[0].email,
        message: 'Enter the 6-digit code sent to your email.',
      };
    }
    const tokens = await this.issue(inserted.rows[0]);
    return { session: { access_token: tokens.access_token, refresh_token: tokens.refresh_token }, user: tokens.user };
  }

  private async issueOtp(email: string, purpose: 'signup' | 'reset') {
    const code = String(randomInt(100000, 1000000));
    const code_hash = await bcrypt.hash(code, 8);
    await this.db.query(`DELETE FROM email_otps WHERE lower(email) = lower($1) AND purpose = $2`, [email, purpose]);
    await this.db.query(
      `INSERT INTO email_otps (email, purpose, code_hash, expires_at) VALUES ($1, $2, $3, now() + interval '10 minutes')`,
      [email.trim(), purpose, code_hash],
    );
    try {
      await this.mailer.sendOtp(email.trim(), code, purpose);
    } catch {
      await this.db.query(`DELETE FROM email_otps WHERE lower(email) = lower($1) AND purpose = $2`, [email, purpose]);
      throw new BadRequestException('The verification email could not be sent. Try again in a moment.');
    }
  }

  private async consumeOtp(email: string, purpose: 'signup' | 'reset', code: string) {
    const found = await this.db.query(
      `SELECT * FROM email_otps WHERE lower(email) = lower($1) AND purpose = $2 AND expires_at > now() ORDER BY created_at DESC LIMIT 1`,
      [email, purpose],
    );
    const row = found.rows[0];
    if (!row) throw new BadRequestException('That code has expired. Request a new one.');
    if ((row.attempts || 0) >= 5) {
      await this.db.query(`DELETE FROM email_otps WHERE id = $1`, [row.id]);
      throw new BadRequestException('Too many attempts. Request a new code.');
    }
    const matches = await bcrypt.compare(String(code || '').trim(), row.code_hash);
    if (!matches) {
      await this.db.query(`UPDATE email_otps SET attempts = coalesce(attempts, 0) + 1 WHERE id = $1`, [row.id]);
      throw new BadRequestException('That code is incorrect.');
    }
    await this.db.query(`DELETE FROM email_otps WHERE lower(email) = lower($1) AND purpose = $2`, [email, purpose]);
  }

  async verifySignup(email: string, code: string) {
    const found = await this.db.query(`SELECT * FROM local_accounts WHERE lower(email) = lower($1)`, [email]);
    const row = found.rows[0];
    if (!row) throw new BadRequestException('No account found with this email.');
    await this.consumeOtp(email, 'signup', code);
    const updated = await this.db.query(
      `UPDATE local_accounts SET account_status = 'approved', rejection_reason = NULL WHERE id = $1 RETURNING *`,
      [row.id],
    );
    const tokens = await this.issue(updated.rows[0]);
    return { session: { access_token: tokens.access_token, refresh_token: tokens.refresh_token }, user: tokens.user };
  }

  async resendOtp(email: string, purpose: 'signup' | 'reset' = 'signup') {
    const kind = purpose === 'reset' ? 'reset' : 'signup';
    const found = await this.db.query(`SELECT id, account_status FROM local_accounts WHERE lower(email) = lower($1)`, [email]);
    if (!found.rows[0]) throw new BadRequestException('No account found with this email.');
    if (kind === 'signup' && found.rows[0].account_status === 'approved') {
      throw new BadRequestException('This account is already verified. Sign in instead.');
    }
    await this.issueOtp(email, kind);
    return { message: 'A new 6-digit code was sent.' };
  }

  /**
   * Accounts imported from the old Supabase project have no password here (Supabase password
   * hashes weren't exported). Create their login record with the same id, so their stores and
   * data stay linked; they then set a password with the emailed reset code.
   */
  private async claimImportedUser(email: string) {
    const imported = await this.db.query(`SELECT id, email, full_name FROM users WHERE lower(email) = lower($1) LIMIT 1`, [email]).catch(() => ({ rows: [] as any[] }));
    const u = imported.rows[0];
    if (!u) return null;
    // Random hash: nobody can sign in with it until the reset code sets a real password.
    const placeholder = await bcrypt.hash(randomInt(0, 2 ** 31).toString(36) + Date.now(), 10);
    const inserted = await this.db.query(
      `INSERT INTO local_accounts (id, email, password_hash, full_name, is_admin, account_status)
       VALUES ($1, $2, $3, $4, $5, 'approved')
       ON CONFLICT DO NOTHING RETURNING id`,
      [u.id, String(u.email).trim(), placeholder, u.full_name || null, this.adminEmailSet().has(String(u.email).trim().toLowerCase())],
    );
    return inserted.rows[0] ?? null;
  }

  private async isUnclaimedImport(email: string) {
    const r = await this.db
      .query(
        `SELECT 1 FROM users u WHERE lower(u.email) = lower($1)
           AND NOT EXISTS (SELECT 1 FROM local_accounts a WHERE lower(a.email) = lower(u.email)) LIMIT 1`,
        [email],
      )
      .catch(() => ({ rows: [] as any[] }));
    return Boolean(r.rows[0]);
  }

  async forgotPassword(email: string) {
    let found = await this.db.query(`SELECT id FROM local_accounts WHERE lower(email) = lower($1)`, [email]);
    if (!found.rows[0] && (await this.claimImportedUser(email))) {
      found = await this.db.query(`SELECT id FROM local_accounts WHERE lower(email) = lower($1)`, [email]);
    }
    if (!found.rows[0]) throw new BadRequestException('No account found with this email. Please sign up first.');
    await this.issueOtp(email, 'reset');
    return { otpRequired: true, email, message: 'Enter the 6-digit code sent to your email.' };
  }

  async resetPassword(email: string, code: string, password: string) {
    if (!password || String(password).length < 8) {
      throw new BadRequestException('Password must be at least 8 characters long.');
    }
    const found = await this.db.query(`SELECT id FROM local_accounts WHERE lower(email) = lower($1)`, [email]);
    if (!found.rows[0]) throw new BadRequestException('No account found with this email.');
    await this.consumeOtp(email, 'reset', code);
    const password_hash = await bcrypt.hash(password, 10);
    await this.db.query(`UPDATE local_accounts SET password_hash = $2 WHERE id = $1`, [found.rows[0].id, password_hash]);
    await this.db.query(`DELETE FROM refresh_tokens WHERE account_id = $1`, [found.rows[0].id]);
    return { message: 'Your password was updated. Sign in with the new password.' };
  }

  async login(email: string, password: string) {
    const found = await this.db.query(`SELECT * FROM local_accounts WHERE lower(email)=lower($1)`, [email]);
    const row = found.rows[0];
    if (!row && (await this.isUnclaimedImport(email))) {
      throw new UnauthorizedException('Your account was moved to our new system. Use “Forgot password” to set a new password, then sign in.');
    }
    if (!row || !(await bcrypt.compare(password, row.password_hash))) {
      throw new UnauthorizedException('Incorrect email or password');
    }
    let account = await this.ensureConfiguredAdmin(row);
    if ((account.account_status || 'approved') === 'pending' && !this.emailVerificationRequired()) {
      // Signed up while email codes were on but never verified: let them in now.
      const approved = await this.db.query(
        `UPDATE local_accounts SET account_status = 'approved' WHERE id = $1 RETURNING *`,
        [account.id],
      );
      account = approved.rows[0] ?? account;
    }
    if ((account.account_status || 'approved') === 'pending') {
      await this.issueOtp(account.email, 'signup');
      return {
        otpRequired: true,
        email: account.email,
        message: 'Enter the 6-digit code sent to your email.',
      };
    }
    this.assertCanSignIn(account);
    return this.issue(account);
  }

  async refresh(refreshToken: string) {
    const found = await this.db.query(
      `SELECT a.* FROM refresh_tokens t JOIN local_accounts a ON a.id = t.account_id
       WHERE t.token = $1 AND t.expires_at > now()`,
      [refreshToken],
    );
    if (!found.rows[0]) throw new UnauthorizedException('Session expired. Please log in again.');
    this.assertCanSignIn(found.rows[0]);
    await this.db.query(`DELETE FROM refresh_tokens WHERE token = $1`, [refreshToken]);
    return this.issue(found.rows[0]);
  }

  async me(userId: string) {
    const found = await this.db.query(`SELECT * FROM local_accounts WHERE id = $1`, [userId]);
    if (!found.rows[0]) throw new UnauthorizedException('Session expired. Please log in again.');
    return { user: this.publicUser(found.rows[0]) };
  }
}
