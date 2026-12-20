import { BadRequestException, ForbiddenException, Injectable, NotFoundException, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { DbService } from '../db/db.service';
import { num } from '../common/images';
import { PaymentScopeHandler, PaymentsService } from '../payments/payments.service';
import { PeopleService, publicPerson } from './people.service';
import { fold, shortName } from './social.util';

type Row = Record<string, any>;

export const LEARN_CATEGORIES: [string, string, string][] = [
  ['akademik', 'Akademik', 'Academic'],
  ['dil', 'Dil', 'Languages'],
  ['spor', 'Spor ve sağlık', 'Sport & health'],
  ['muzik', 'Müzik', 'Music'],
  ['sanat', 'Sanat', 'Art'],
  ['moda', 'Moda ve dikiş', 'Fashion & sewing'],
  ['gelisim', 'Kişisel gelişim', 'Personal growth'],
  ['yazilim', 'Yazılım', 'Software'],
];

export const FREE_TUTORS = 10;
export const CREDIT_PACK = { credits: 10, price: 50 };
const REPLY_HOURS = 48;
const CONFIRM_HOURS = 72;
const LESSON_MINUTES = 60;

@Injectable()
export class LearnService implements OnModuleInit, OnModuleDestroy {
  private timer: NodeJS.Timeout | null = null;

  constructor(
    private db: DbService,
    private people: PeopleService,
    private payments: PaymentsService,
  ) {}

  onModuleInit() {
    this.payments.register('learn_credits', this.creditPayments());
    this.timer = setInterval(() => void this.sweep().catch((e) => console.error('[social] learn sweep', e.message)), 60_000);
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  /* ---------------- Tutors ---------------- */

  private async mapTutors(rows: Row[], viewerId: string | null) {
    const people = await this.people.byIds(rows.map((r) => r.id));
    const viewer = viewerId ? (await this.people.byIds([viewerId])).get(viewerId) : null;
    return rows.map((t) => {
      const p = people.get(t.id);
      const place = t.in_person ? this.people.placeLabel(viewer?.district, p?.district, true) : null;
      const held = num(t.held_count);
      const noShow = num(t.no_show_count);
      return {
        id: t.id,
        person: publicPerson(p),
        initials: (p?.display_name || '?').split(/\s+/).map((x) => x.charAt(0)).slice(0, 2).join('').toLocaleUpperCase('tr-TR'),
        category: t.category,
        title: t.title,
        topics: t.topics || [],
        bio: t.bio,
        hourly_rate: t.hourly_rate ? num(t.hourly_rate) : null,
        online: t.online === true,
        in_person: t.in_person === true,
        first_free: t.first_free === true,
        age_groups: t.age_groups || [],
        years: t.years,
        reply_minutes: t.reply_minutes,
        rating_avg: Number(t.rating_avg || 0),
        rating_count: num(t.rating_count),
        reliability: held + noShow ? Math.round((held / (held + noShow)) * 100) : null,
        paused: t.paused === true,
        hue: t.hue,
        place,
        is_me: viewerId === t.id,
      };
    });
  }

  async search(viewerId: string | null, q: Record<string, any>) {
    const r = await this.db.query(`SELECT * FROM social_tutors WHERE NOT paused OR id = $1::uuid ORDER BY rating_count DESC`, [viewerId]);
    let list = await this.mapTutors(r.rows, viewerId);
    const term = fold(String(q.q || '').trim());
    if (term) {
      const words = term.split(/\s+/);
      list = list.filter((t) => {
        const hay = fold([t.title, t.topics.join(' '), t.bio, t.person?.display_name, LEARN_CATEGORIES.find((c) => c[0] === t.category)?.[1]].join(' '));
        return words.every((w) => hay.includes(w));
      });
    }
    // A chosen topic locks the search to it ("Matematik" never shows a pilates teacher).
    if (q.topic) list = list.filter((t) => t.topics.some((x: string) => fold(x) === fold(String(q.topic))));
    if (q.cat) list = list.filter((t) => t.category === q.cat);
    if (q.online === '1') list = list.filter((t) => t.online);
    if (q.in_person === '1') list = list.filter((t) => t.in_person);
    if (q.first_free === '1') list = list.filter((t) => t.first_free);
    if (q.age) list = list.filter((t) => !t.age_groups.length || t.age_groups.includes(q.age));
    if (q.nearby === '1') list = list.filter((t) => t.in_person && t.place?.km != null && t.place.km <= 10);
    const sort = q.sort || (q.nearby === '1' ? 'nearest' : 'recommended');
    if (sort === 'rating') list.sort((a, b) => b.rating_avg - a.rating_avg);
    else if (sort === 'price_asc') list.sort((a, b) => (a.hourly_rate ?? 1e9) - (b.hourly_rate ?? 1e9));
    else if (sort === 'price_desc') list.sort((a, b) => (b.hourly_rate ?? 0) - (a.hourly_rate ?? 0));
    else if (sort === 'nearest') list.sort((a, b) => (a.place?.km ?? 9999) - (b.place?.km ?? 9999) || Number(a.place?.other_side) - Number(b.place?.other_side));
    return { items: list.filter((t) => !t.paused || t.is_me), categories: LEARN_CATEGORIES };
  }

  /** Typing "mat" suggests Matematik, Mat pilates and matching teachers. */
  async suggest(viewerId: string | null, q: string) {
    const term = fold(q.trim());
    if (!term) {
      const popular = await this.db.query(`SELECT unnest(topics) AS topic, count(*)::int AS n FROM social_tutors WHERE NOT paused GROUP BY 1 ORDER BY n DESC LIMIT 8`);
      return { topics: popular.rows.map((r) => ({ topic: r.topic, count: r.n })), tutors: [], categories: [] };
    }
    const r = await this.db.query(`SELECT * FROM social_tutors WHERE NOT paused`);
    const counts = new Map<string, number>();
    for (const t of r.rows) for (const topic of t.topics || []) if (fold(topic).includes(term)) counts.set(topic, (counts.get(topic) ?? 0) + 1);
    const tutors = (await this.mapTutors(r.rows, viewerId)).filter((t) => fold(`${t.person?.display_name} ${t.title}`).includes(term)).slice(0, 4);
    return {
      topics: [...counts.entries()]
        .sort((a, b) => Number(fold(b[0]).startsWith(term)) - Number(fold(a[0]).startsWith(term)) || b[1] - a[1])
        .slice(0, 6)
        .map(([topic, count]) => ({ topic, count })),
      tutors,
      categories: LEARN_CATEGORIES.filter((c) => fold(c[1]).includes(term) || fold(c[2]).includes(term)).map((c) => ({ key: c[0], tr: c[1], en: c[2] })),
    };
  }

  async tutor(id: string, viewerId: string | null) {
    const r = await this.db.query(`SELECT * FROM social_tutors WHERE id = $1`, [id]);
    if (!r.rows[0] || (r.rows[0].paused && viewerId !== id)) throw new NotFoundException('Teacher not found');
    const [t] = await this.mapTutors(r.rows, viewerId);
    const reviews = await this.db.query(`SELECT * FROM social_tutor_reviews WHERE tutor_id = $1 ORDER BY created_at DESC LIMIT 50`, [id]);
    const students = await this.people.byIds(reviews.rows.map((x) => x.student_id));
    const contacted = viewerId ? await this.hasContacted(viewerId, id) : false;
    const open = viewerId
      ? (
          await this.db.query(
            `SELECT id FROM social_lesson_requests WHERE student_id = $1 AND tutor_id = $2 AND status IN ('sent','replied','scheduled') LIMIT 1`,
            [viewerId, id],
          )
        ).rows[0]
      : null;
    return {
      ...t,
      reviews: reviews.rows.map((x) => ({ id: x.id, rating: x.rating, body: x.body, name: shortName(students.get(x.student_id)?.display_name), at: x.created_at })),
      already_contacted: contacted,
      open_request_id: open?.id || null,
    };
  }

  async myTutorProfile(userId: string) {
    const r = await this.db.query(`SELECT * FROM social_tutors WHERE id = $1`, [userId]);
    if (!r.rows[0]) return null;
    return (await this.mapTutors(r.rows, userId))[0];
  }

  async saveTutorProfile(userId: string, body: any) {
    await this.people.ensure(userId);
    const cat = LEARN_CATEGORIES.find((c) => c[0] === body.category);
    if (!cat) throw new BadRequestException('Choose a category.');
    const title = String(body.title || '').trim();
    if (title.length < 5) throw new BadRequestException('Describe what you teach in a short line.');
    const topics = (Array.isArray(body.topics) ? body.topics : String(body.topics || '').split(','))
      .map((x: string) => String(x).trim())
      .filter(Boolean)
      .slice(0, 8);
    if (!topics.length) throw new BadRequestException('Add at least one topic.');
    if (!body.online && !body.in_person) throw new BadRequestException('Choose online, face to face or both.');
    await this.db.query(
      `INSERT INTO social_tutors (id, category, title, topics, bio, hourly_rate, online, in_person, first_free, age_groups, years, hue)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11, floor(random()*360))
       ON CONFLICT (id) DO UPDATE SET category = EXCLUDED.category, title = EXCLUDED.title, topics = EXCLUDED.topics, bio = EXCLUDED.bio,
         hourly_rate = EXCLUDED.hourly_rate, online = EXCLUDED.online, in_person = EXCLUDED.in_person, first_free = EXCLUDED.first_free,
         age_groups = EXCLUDED.age_groups, years = EXCLUDED.years`,
      [
        userId,
        cat[0],
        title.slice(0, 90),
        topics,
        body.bio ? String(body.bio).slice(0, 1200) : null,
        body.hourly_rate ? Number(body.hourly_rate) : null,
        body.online === true,
        body.in_person === true,
        body.first_free === true,
        Array.isArray(body.age_groups) ? body.age_groups : [],
        Number(body.years) || 0,
      ],
    );
    return this.myTutorProfile(userId);
  }

  async pauseTutor(userId: string, paused: boolean) {
    await this.db.query(`UPDATE social_tutors SET paused = $2 WHERE id = $1`, [userId, paused]);
    return this.myTutorProfile(userId);
  }

  /* ---------------- Credits ---------------- */

  private async hasContacted(userId: string, tutorId: string) {
    const w = await this.db.query(`SELECT contacted FROM social_learn_wallets WHERE user_id = $1`, [userId]);
    return Boolean(w.rows[0]?.contacted?.includes(tutorId));
  }

  async wallet(userId: string) {
    const p = await this.people.ensure(userId);
    await this.db.query(`INSERT INTO social_learn_wallets (user_id) VALUES ($1) ON CONFLICT DO NOTHING`, [userId]);
    const w = (await this.db.query(`SELECT * FROM social_learn_wallets WHERE user_id = $1`, [userId])).rows[0];
    const hash = await this.people.phoneHashFor(userId);
    const claim = hash ? (await this.db.query(`SELECT * FROM social_phone_claims WHERE phone_hash = $1`, [hash])).rows[0] : null;
    return {
      phone_verified: Boolean(p.phone_verified_at),
      free_total: FREE_TUTORS,
      free_left: claim ? Math.max(0, FREE_TUTORS - num(claim.free_used)) : p.phone_verified_at ? 0 : FREE_TUTORS,
      paid_credits: num(w.paid_credits),
      contacted: (w.contacted || []).length,
      pack: CREDIT_PACK,
    };
  }

  /**
   * Starts a 50 TL credit pack purchase. Demo: the test card is accepted and
   * credits are added at once. Live: returns the PayTR iframe; credits are
   * added when PayTR confirms the payment.
   */
  async buyCredits(userId: string, card: any, ip: string) {
    if (!this.payments.live) {
      const number = String(card?.number || '').replace(/\D/g, '');
      if (number.length < 15) throw new BadRequestException('Check the card number.');
    }
    const purchase = await this.db.query(
      `INSERT INTO social_credit_purchases (user_id, credits, amount, status) VALUES ($1, $2, $3, 'pending') RETURNING id`,
      [userId, CREDIT_PACK.credits, CREDIT_PACK.price],
    );
    const payment = await this.payments.start('learn_credits', purchase.rows[0].id, userId, ip);
    if (payment.demo) {
      await this.payments.confirmDemo(payment.transactionId);
      return this.wallet(userId);
    }
    return { ...(await this.wallet(userId)), payment };
  }

  private creditPayments(): PaymentScopeHandler {
    const load = async (purchaseId: string) => {
      const row = (await this.db.query(`SELECT * FROM social_credit_purchases WHERE id::text = $1`, [purchaseId])).rows[0];
      if (!row) throw new NotFoundException('Purchase not found');
      return row;
    };
    return {
      describe: async (purchaseId, actorId) => {
        const row = await load(purchaseId);
        if (row.user_id !== actorId) throw new ForbiddenException('Not your purchase');
        const contact = await this.people.paymentContact(row.user_id);
        return {
          amount: num(row.amount),
          email: contact.email,
          name: contact.name,
          basket: [{ name: `Öğretmen kredisi (${row.credits})`, price: num(row.amount), quantity: 1 }],
          ownerId: row.user_id,
          alreadyPaid: row.status === 'paid',
        };
      },
      onPaid: async (tx) => {
        const row = await load(tx.order_id);
        await this.db.query(`UPDATE social_credit_purchases SET status = 'paid' WHERE id = $1`, [row.id]);
        await this.db.query(`INSERT INTO social_learn_wallets (user_id) VALUES ($1) ON CONFLICT DO NOTHING`, [row.user_id]);
        await this.db.query(`UPDATE social_learn_wallets SET paid_credits = paid_credits + $2, updated_at = now() WHERE user_id = $1`, [
          row.user_id,
          num(row.credits),
        ]);
      },
      onFailed: async (tx) => {
        await this.db.query(`UPDATE social_credit_purchases SET status = 'failed' WHERE id::text = $1`, [tx.order_id]);
      },
    };
  }

  /** Spends a credit only for a tutor the student has never contacted. */
  private async spendCredit(userId: string, tutorId: string): Promise<'contacted' | 'free' | 'paid'> {
    if (await this.hasContacted(userId, tutorId)) return 'contacted';
    const p = await this.people.ensure(userId);
    if (!p.phone_verified_at) {
      throw new BadRequestException({ statusCode: 400, message: 'Verify your phone number to use your free teacher credits.', code: 'phone_required' });
    }
    const hash = await this.people.phoneHashFor(userId);
    const claim = (await this.db.query(`SELECT * FROM social_phone_claims WHERE phone_hash = $1`, [hash])).rows[0];
    let kind: 'free' | 'paid';
    if (claim && num(claim.free_used) < FREE_TUTORS) {
      await this.db.query(`UPDATE social_phone_claims SET free_used = free_used + 1 WHERE phone_hash = $1`, [hash]);
      kind = 'free';
    } else {
      const w = await this.db.query(
        `UPDATE social_learn_wallets SET paid_credits = paid_credits - 1 WHERE user_id = $1 AND paid_credits > 0 RETURNING paid_credits`,
        [userId],
      );
      if (!w.rows[0]) {
        throw new BadRequestException({ statusCode: 400, message: 'You’ve used your free teachers. Buy credits to contact a new teacher.', code: 'no_credits' });
      }
      kind = 'paid';
    }
    await this.db.query(
      `INSERT INTO social_learn_wallets (user_id, contacted) VALUES ($1, ARRAY[$2]::uuid[])
       ON CONFLICT (user_id) DO UPDATE SET contacted = array_append(social_learn_wallets.contacted, $2::uuid)`,
      [userId, tutorId],
    );
    return kind;
  }

  private async refundCredit(req: Row) {
    if (req.credit_refunded || !['free', 'paid'].includes(req.credit)) return;
    if (req.credit === 'free') {
      const hash = await this.people.phoneHashFor(req.student_id);
      if (hash) await this.db.query(`UPDATE social_phone_claims SET free_used = greatest(0, free_used - 1) WHERE phone_hash = $1`, [hash]);
    } else {
      await this.db.query(`UPDATE social_learn_wallets SET paid_credits = paid_credits + 1 WHERE user_id = $1`, [req.student_id]);
    }
    await this.db.query(`UPDATE social_learn_wallets SET contacted = array_remove(contacted, $2::uuid) WHERE user_id = $1`, [
      req.student_id,
      req.tutor_id,
    ]);
    await this.db.query(`UPDATE social_lesson_requests SET credit_refunded = true WHERE id = $1`, [req.id]);
    await this.people.notify(req.student_id, 'lesson_credit_refunded', null, 'lesson', req.id, { kind: req.credit });
  }

  /* ---------------- Requests ---------------- */

  async createRequest(userId: string, body: any) {
    const tutorId = String(body.tutor_id || '');
    if (tutorId === userId) throw new BadRequestException('You can’t request a lesson from yourself.');
    const t = await this.db.query(`SELECT * FROM social_tutors WHERE id = $1 AND NOT paused`, [tutorId]);
    if (!t.rows[0]) throw new NotFoundException('Teacher not found');
    for (const k of ['topic', 'level', 'mode', 'when_text']) {
      if (!String(body[k] || '').trim()) throw new BadRequestException('Fill in topic, level, lesson type and time.');
    }
    const open = await this.db.query(
      `SELECT id FROM social_lesson_requests WHERE student_id = $1 AND tutor_id = $2 AND topic = $3 AND status IN ('sent','replied','scheduled')`,
      [userId, tutorId, body.topic],
    );
    if (open.rows[0]) return { id: open.rows[0].id, existing: true };
    const credit = await this.spendCredit(userId, tutorId);
    const thread = await this.db.query(`INSERT INTO social_threads (box, created_by) VALUES ('lesson', $1) RETURNING id`, [userId]);
    for (const id of [userId, tutorId]) {
      await this.db.query(`INSERT INTO social_thread_members (thread_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [thread.rows[0].id, id]);
    }
    const r = await this.db.query(
      `INSERT INTO social_lesson_requests (student_id, tutor_id, for_whom, topic, level, mode, when_text, note, credit, thread_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [
        userId,
        tutorId,
        body.for_whom === 'child' ? 'child' : 'self',
        String(body.topic).slice(0, 60),
        String(body.level).slice(0, 40),
        String(body.mode).slice(0, 20),
        String(body.when_text).slice(0, 60),
        body.note ? String(body.note).slice(0, 600) : null,
        credit === 'contacted' ? null : credit,
        thread.rows[0].id,
      ],
    );
    if (body.note) {
      await this.db.query(`INSERT INTO social_thread_messages (thread_id, sender_id, body) VALUES ($1, $2, $3)`, [
        thread.rows[0].id,
        userId,
        String(body.note).slice(0, 600),
      ]);
    }
    await this.people.notify(tutorId, 'lesson_request', userId, 'lesson', r.rows[0].id, { topic: body.topic });
    return { id: r.rows[0].id, credit };
  }

  private async getReq(id: string, userId: string) {
    const r = await this.db.query(`SELECT * FROM social_lesson_requests WHERE id = $1`, [id]);
    const req = r.rows[0];
    if (!req) throw new NotFoundException('Request not found');
    if (req.student_id !== userId && req.tutor_id !== userId) throw new ForbiddenException('Not your request.');
    return req;
  }

  private async mapRequests(rows: Row[], userId: string) {
    const people = await this.people.byIds(rows.flatMap((r) => [r.student_id, r.tutor_id]));
    const tutors = await this.db.query(`SELECT * FROM social_tutors WHERE id = ANY($1::uuid[])`, [rows.map((r) => r.tutor_id)]);
    const tutorMap = new Map((await this.mapTutors(tutors.rows, userId)).map((t) => [t.id, t]));
    const reviews = await this.db.query(`SELECT request_id, rating FROM social_tutor_reviews WHERE request_id = ANY($1::uuid[])`, [rows.map((r) => r.id)]);
    const reviewMap = new Map(reviews.rows.map((x) => [x.request_id, x.rating]));
    const unread = await this.db.query(
      `SELECT m.thread_id, count(*)::int AS n FROM social_thread_messages m
         JOIN social_thread_members me ON me.thread_id = m.thread_id AND me.user_id = $1
        WHERE m.thread_id = ANY($2::uuid[]) AND coalesce(m.sender_id::text,'') <> $1::text AND (me.last_read_at IS NULL OR m.created_at > me.last_read_at)
        GROUP BY m.thread_id`,
      [userId, rows.map((r) => r.thread_id).filter(Boolean)],
    );
    const unreadMap = new Map(unread.rows.map((u) => [u.thread_id, u.n]));
    const now = Date.now();
    return rows.map((r) => {
      const asStudent = r.student_id === userId;
      const end = r.scheduled_at ? new Date(r.scheduled_at).getTime() + LESSON_MINUTES * 60_000 : null;
      return {
        id: r.id,
        role: asStudent ? 'student' : 'tutor',
        tutor: tutorMap.get(r.tutor_id) || { person: publicPerson(people.get(r.tutor_id)) },
        // Teachers see the student by first name and initial.
        student_name: shortName(people.get(r.student_id)?.display_name),
        for_whom: r.for_whom,
        topic: r.topic,
        level: r.level,
        mode: r.mode,
        when_text: r.when_text,
        note: r.note,
        status: r.status,
        credit: r.credit,
        credit_refunded: r.credit_refunded,
        proposed_times: r.proposed_times || [],
        scheduled_at: r.scheduled_at,
        meeting_link: r.meeting_link,
        lesson_passed: end != null && end < now,
        join_open: Boolean(r.meeting_link && r.scheduled_at && new Date(r.scheduled_at).getTime() - 15 * 60_000 < now && end! > now),
        my_answer: asStudent ? r.student_answer : r.tutor_answer,
        other_answer: asStudent ? r.tutor_answer : r.student_answer,
        objection_until: r.objection_until,
        decline_reason: r.decline_reason,
        reply_deadline: r.status === 'sent' ? new Date(new Date(r.created_at).getTime() + REPLY_HOURS * 3600_000).toISOString() : null,
        can_review: asStudent && r.status === 'held' && !reviewMap.has(r.id),
        my_review: reviewMap.get(r.id) ?? null,
        thread_id: r.thread_id,
        unread: unreadMap.get(r.thread_id) ?? 0,
        created_at: r.created_at,
        updated_at: r.updated_at,
      };
    });
  }

  async requests(userId: string) {
    const r = await this.db.query(
      `SELECT * FROM social_lesson_requests WHERE student_id = $1 OR tutor_id = $1 ORDER BY updated_at DESC`,
      [userId],
    );
    const list = await this.mapRequests(r.rows, userId);
    return { as_student: list.filter((x) => x.role === 'student'), as_tutor: list.filter((x) => x.role === 'tutor') };
  }

  async request(userId: string, id: string) {
    const req = await this.getReq(id, userId);
    const [mapped] = await this.mapRequests([req], userId);
    const msgs = req.thread_id
      ? await this.db.query(`SELECT * FROM social_thread_messages WHERE thread_id = $1 ORDER BY created_at ASC`, [req.thread_id])
      : { rows: [] };
    if (req.thread_id) {
      await this.db.query(`UPDATE social_thread_members SET last_read_at = now() WHERE thread_id = $1 AND user_id = $2`, [req.thread_id, userId]);
    }
    return {
      ...mapped,
      messages: msgs.rows.map((m) => ({ id: m.id, mine: m.sender_id === userId, system: !m.sender_id, body: m.body, created_at: m.created_at })),
    };
  }

  async message(userId: string, id: string, body: string) {
    const req = await this.getReq(id, userId);
    const text = String(body || '').trim();
    if (!text) throw new BadRequestException('Write a message.');
    await this.db.query(`INSERT INTO social_thread_messages (thread_id, sender_id, body) VALUES ($1, $2, $3)`, [req.thread_id, userId, text.slice(0, 2000)]);
    if (req.tutor_id === userId && req.status === 'sent') {
      await this.db.query(`UPDATE social_lesson_requests SET status = 'replied', replied_at = now(), updated_at = now() WHERE id = $1`, [id]);
      await this.trackReply(req);
    } else {
      await this.db.query(`UPDATE social_lesson_requests SET updated_at = now() WHERE id = $1`, [id]);
    }
    await this.people.notify(req.tutor_id === userId ? req.student_id : req.tutor_id, 'lesson_message', userId, 'lesson', id, { topic: req.topic });
    return this.request(userId, id);
  }

  private async trackReply(req: Row) {
    const minutes = Math.max(1, Math.round((Date.now() - new Date(req.created_at).getTime()) / 60_000));
    await this.db.query(
      `UPDATE social_tutors SET reply_minutes = CASE WHEN reply_minutes IS NULL THEN $2 ELSE round((reply_minutes * 3 + $2) / 4.0) END WHERE id = $1`,
      [req.tutor_id, minutes],
    );
  }

  private async system(req: Row, text: string) {
    if (req.thread_id) await this.db.query(`INSERT INTO social_thread_messages (thread_id, sender_id, body, kind) VALUES ($1, NULL, $2, 'system')`, [req.thread_id, text]);
  }

  async act(userId: string, id: string, body: any) {
    const req = await this.getReq(id, userId);
    const isTutor = req.tutor_id === userId;
    const isStudent = req.student_id === userId;
    const action = String(body.action || '');
    const now = new Date();
    const lessonEnd = req.scheduled_at ? new Date(new Date(req.scheduled_at).getTime() + LESSON_MINUTES * 60_000) : null;

    switch (action) {
      case 'propose_times': {
        if (!isTutor || !['sent', 'replied'].includes(req.status)) throw new BadRequestException('Not possible now.');
        const times = (Array.isArray(body.times) ? body.times : []).slice(0, 3).map((t: string) => new Date(t));
        if (!times.length || times.some((d: Date) => Number.isNaN(d.getTime()) || d < now)) throw new BadRequestException('Offer up to 3 future times.');
        await this.db.query(
          `UPDATE social_lesson_requests SET status = 'replied', proposed_times = $2, replied_at = coalesce(replied_at, now()), updated_at = now() WHERE id = $1`,
          [id, times.map((d: Date) => d.toISOString())],
        );
        if (req.status === 'sent') await this.trackReply(req);
        await this.system(req, 'Hoca saat önerdi.');
        await this.people.notify(req.student_id, 'lesson_times', userId, 'lesson', id, { topic: req.topic });
        break;
      }
      case 'decline': {
        if (!isTutor || !['sent', 'replied'].includes(req.status)) throw new BadRequestException('Not possible now.');
        await this.db.query(`UPDATE social_lesson_requests SET status = 'declined', decline_reason = $2, updated_at = now() WHERE id = $1`, [
          id,
          body.reason ? String(body.reason).slice(0, 200) : null,
        ]);
        await this.refundCredit(req);
        await this.system(req, 'Hoca bu talebi kabul edemedi. Kullandığın hak geri verildi.');
        await this.people.notify(req.student_id, 'lesson_declined', userId, 'lesson', id, { topic: req.topic });
        break;
      }
      case 'pick_time': {
        if (!isStudent || req.status !== 'replied') throw new BadRequestException('Not possible now.');
        const pick = new Date(body.time);
        if (!(req.proposed_times || []).some((t: Date) => new Date(t).getTime() === pick.getTime())) throw new BadRequestException('Pick one of the offered times.');
        await this.db.query(`UPDATE social_lesson_requests SET status = 'scheduled', scheduled_at = $2, updated_at = now() WHERE id = $1`, [id, pick.toISOString()]);
        await this.system(req, 'Ders planlandı.');
        await this.people.notify(req.tutor_id, 'lesson_scheduled', userId, 'lesson', id, { topic: req.topic, time: pick.toISOString() });
        break;
      }
      case 'ask_other_time': {
        if (!isStudent || req.status !== 'replied') throw new BadRequestException('Not possible now.');
        await this.db.query(`INSERT INTO social_thread_messages (thread_id, sender_id, body) VALUES ($1, $2, $3)`, [
          req.thread_id,
          userId,
          String(body.note || 'Önerilen saatler bana uymuyor, başka bir saat önerebilir misiniz?').slice(0, 400),
        ]);
        await this.people.notify(req.tutor_id, 'lesson_message', userId, 'lesson', id, { topic: req.topic });
        break;
      }
      case 'set_link': {
        if (!isTutor || req.status !== 'scheduled') throw new BadRequestException('Not possible now.');
        const link = String(body.link || '').trim();
        if (!/^https?:\/\//i.test(link)) throw new BadRequestException('Paste a meeting link (https://…).');
        await this.db.query(`UPDATE social_lesson_requests SET meeting_link = $2, updated_at = now() WHERE id = $1`, [id, link.slice(0, 300)]);
        break;
      }
      case 'cancel': {
        if (!['sent', 'replied', 'scheduled'].includes(req.status)) throw new BadRequestException('Not possible now.');
        if (req.status === 'scheduled' && lessonEnd && lessonEnd < now) throw new BadRequestException('The lesson time has passed.');
        await this.db.query(`UPDATE social_lesson_requests SET status = 'cancelled', updated_at = now() WHERE id = $1`, [id]);
        await this.system(req, isStudent ? 'Öğrenci talebi iptal etti.' : 'Hoca dersi iptal etti.');
        // A teacher cancelling counts like declining: the credit comes back.
        if (isTutor) await this.refundCredit(req);
        await this.people.notify(isStudent ? req.tutor_id : req.student_id, 'lesson_cancelled', userId, 'lesson', id, { topic: req.topic });
        break;
      }
      case 'answer': {
        // "Did the lesson happen?" — student: yes | tutor_no_show; tutor: held | student_no_show; objection: student objects.
        if (req.status !== 'scheduled' && !(req.status === 'pending_objection' && isStudent) && !(req.status === 'pending_tutor' && isTutor)) {
          throw new BadRequestException('Not possible now.');
        }
        if (!lessonEnd || lessonEnd > now) throw new BadRequestException('You can answer after the lesson time.');
        const answer = String(body.answer || '');
        const allowed = isStudent
          ? ['yes', 'tutor_no_show']
          : req.status === 'pending_tutor'
            ? ['held', 'admit_no_show']
            : ['held', 'student_no_show'];
        if (!allowed.includes(answer)) throw new BadRequestException('Unknown answer.');
        await this.db.query(`UPDATE social_lesson_requests SET ${isStudent ? 'student_answer' : 'tutor_answer'} = $2, updated_at = now() WHERE id = $1`, [id, answer]);
        await this.resolve(id);
        break;
      }
      default:
        throw new BadRequestException('Unknown action');
    }
    return this.request(userId, id);
  }

  /** Applies the confirmation rules once answers come in. */
  private async resolve(id: string) {
    const req = (await this.db.query(`SELECT * FROM social_lesson_requests WHERE id = $1`, [id])).rows[0];
    const s = req.student_answer;
    const t = req.tutor_answer;
    const set = async (status: string, extra = '') => {
      await this.db.query(`UPDATE social_lesson_requests SET status = $2${extra}, updated_at = now() WHERE id = $1`, [id, status]);
    };
    if (s === 'yes' && t !== 'student_no_show') {
      await set('held');
      await this.db.query(`UPDATE social_tutors SET held_count = held_count + 1 WHERE id = $1`, [req.tutor_id]);
      await this.system(req, 'Ders yapıldı olarak onaylandı. Değerlendirme yapabilirsin.');
      return;
    }
    if (t === 'student_no_show' && s === 'yes') {
      await set('disputed');
      await this.system(req, 'Cevaplar uyuşmuyor; destek ekibi inceleyecek.');
      return;
    }
    if (t === 'student_no_show' && !s) {
      // The student has 72 hours to object.
      await set('pending_objection', `, objection_until = now() + interval '${CONFIRM_HOURS} hours'`);
      await this.people.notify(req.student_id, 'lesson_no_show_reported', req.tutor_id, 'lesson', id, { topic: req.topic });
      return;
    }
    if (s === 'tutor_no_show' && !t) {
      // The teacher is asked.
      await set('pending_tutor', `, objection_until = now() + interval '${CONFIRM_HOURS} hours'`);
      await this.people.notify(req.tutor_id, 'lesson_no_show_reported', req.student_id, 'lesson', id, { topic: req.topic });
      return;
    }
    if (s === 'tutor_no_show' && t === 'student_no_show') {
      await set('disputed');
      return;
    }
    if (s === 'tutor_no_show' && t === 'held') {
      await set('disputed');
      await this.system(req, 'Cevaplar uyuşmuyor; destek ekibi inceleyecek.');
      return;
    }
    if (s === 'tutor_no_show' && t === 'admit_no_show') {
      await set('no_show_tutor');
      await this.db.query(`UPDATE social_tutors SET no_show_count = no_show_count + 1 WHERE id = $1`, [req.tutor_id]);
      return;
    }
    if (t === 'held' && !s) return; // Wait for the student, or 72 hours.
  }

  async review(userId: string, id: string, body: any) {
    const req = await this.getReq(id, userId);
    if (req.student_id !== userId) throw new ForbiddenException('Only the student can review.');
    if (req.status !== 'held') throw new BadRequestException('You can review once the lesson is confirmed as held.');
    const rating = Math.round(Number(body.rating));
    if (!(rating >= 1 && rating <= 5)) throw new BadRequestException('Give 1 to 5 stars.');
    await this.db.query(
      `INSERT INTO social_tutor_reviews (request_id, tutor_id, student_id, rating, body) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (request_id) DO NOTHING`,
      [id, req.tutor_id, userId, rating, body.body ? String(body.body).slice(0, 800) : null],
    );
    await this.db.query(
      `UPDATE social_tutors t SET rating_avg = x.avg, rating_count = x.n
         FROM (SELECT avg(rating)::float AS avg, count(*)::int AS n FROM social_tutor_reviews WHERE tutor_id = $1) x WHERE t.id = $1`,
      [req.tutor_id],
    );
    await this.people.notify(req.tutor_id, 'lesson_review', userId, 'lesson', id, { rating });
    return this.request(userId, id);
  }

  /* ---------------- Support review (admin) ---------------- */

  /** Lessons where student and teacher disagree, for the support team. */
  async adminDisputes(status = 'disputed') {
    const r = await this.db.query(
      `SELECT r.*, r.tutor_id AS tutor_user_id FROM social_lesson_requests r
        WHERE ($1 = 'all' AND r.status IN ('disputed','held','no_show_tutor','no_show_student') AND r.resolution_note IS NOT NULL)
           OR r.status = $1
        ORDER BY r.updated_at DESC LIMIT 200`,
      [status],
    );
    const people = await this.people.byIds(r.rows.flatMap((x) => [x.student_id, x.tutor_user_id]));
    const count = (await this.db.query(`SELECT count(*)::int AS n FROM social_lesson_requests WHERE status = 'disputed'`)).rows[0].n;
    return {
      disputed: count,
      lessons: r.rows.map((x) => ({
        id: x.id,
        topic: x.topic,
        mode: x.mode,
        scheduled_at: x.scheduled_at,
        status: x.status,
        student: people.get(x.student_id)?.username ?? null,
        tutor: people.get(x.tutor_user_id)?.username ?? null,
        student_answer: x.student_answer,
        tutor_answer: x.tutor_answer,
        resolution_note: x.resolution_note,
        updated_at: x.updated_at,
        thread_id: x.thread_id,
      })),
    };
  }

  /**
   * Support decides a disputed lesson. "held" counts for the teacher and opens reviews;
   * a no-show lowers the reliability rate of the person who didn't show.
   */
  async adminResolve(id: string, outcome: string, note: string) {
    if (!['held', 'no_show_tutor', 'no_show_student'].includes(outcome)) throw new BadRequestException('Choose held, teacher no-show or student no-show.');
    const req = (await this.db.query(`SELECT * FROM social_lesson_requests WHERE id = $1`, [id])).rows[0];
    if (!req) throw new NotFoundException('Lesson not found');
    if (req.status !== 'disputed') throw new BadRequestException('Only disputed lessons can be decided here.');
    const text = String(note || '').trim().slice(0, 500);
    if (!text) throw new BadRequestException('Write a short note for both sides.');
    await this.db.query(`UPDATE social_lesson_requests SET status = $2, resolution_note = $3, updated_at = now() WHERE id = $1`, [id, outcome, text]);
    if (outcome === 'held') {
      await this.db.query(`UPDATE social_tutors SET held_count = held_count + 1 WHERE id = $1`, [req.tutor_id]);
    } else if (outcome === 'no_show_tutor') {
      await this.db.query(`UPDATE social_tutors SET no_show_count = no_show_count + 1 WHERE id = $1`, [req.tutor_id]);
    } else {
      await this.db.query(
        `INSERT INTO social_learn_wallets (user_id, student_no_shows) VALUES ($1, 1)
         ON CONFLICT (user_id) DO UPDATE SET student_no_shows = social_learn_wallets.student_no_shows + 1, updated_at = now()`,
        [req.student_id],
      );
    }
    const label = outcome === 'held' ? 'Ders yapıldı sayıldı' : outcome === 'no_show_tutor' ? 'Hoca gelmedi olarak karar verildi' : 'Öğrenci gelmedi olarak karar verildi';
    await this.system(req, `Destek ekibi kararı: ${label}. Not: ${text}`);
    return { id, status: outcome };
  }

  /* ---------------- Timers ---------------- */

  async sweep() {
    // No reply within 48 hours: the request expires and the credit comes back.
    const late = await this.db.query(
      `SELECT * FROM social_lesson_requests WHERE status = 'sent' AND created_at < now() - interval '${REPLY_HOURS} hours'`,
    );
    for (const r of late.rows) {
      await this.db.query(`UPDATE social_lesson_requests SET status = 'expired', updated_at = now() WHERE id = $1`, [r.id]);
      await this.refundCredit(r);
      await this.system(r, 'Hoca 48 saat içinde yanıt vermedi. Kullandığın hak geri verildi.');
    }
    // No student answer within 72 hours after the lesson: it counts as held.
    const silent = await this.db.query(
      `SELECT * FROM social_lesson_requests WHERE status = 'scheduled' AND student_answer IS NULL
         AND scheduled_at + interval '${LESSON_MINUTES} minutes' < now() - interval '${CONFIRM_HOURS} hours'`,
    );
    for (const r of silent.rows) {
      if (r.tutor_answer === 'student_no_show') continue;
      await this.db.query(`UPDATE social_lesson_requests SET status = 'held', updated_at = now() WHERE id = $1`, [r.id]);
      await this.db.query(`UPDATE social_tutors SET held_count = held_count + 1 WHERE id = $1`, [r.tutor_id]);
      await this.system(r, '72 saat içinde cevap gelmediği için ders yapıldı sayıldı.');
    }
    // Objection windows that ran out.
    const noObjection = await this.db.query(
      `SELECT * FROM social_lesson_requests WHERE status = 'pending_objection' AND objection_until < now()`,
    );
    for (const r of noObjection.rows) {
      await this.db.query(`UPDATE social_lesson_requests SET status = 'no_show_student', updated_at = now() WHERE id = $1`, [r.id]);
      // A confirmed no-show lowers the student's reliability rate.
      await this.db.query(
        `INSERT INTO social_learn_wallets (user_id, student_no_shows) VALUES ($1, 1)
         ON CONFLICT (user_id) DO UPDATE SET student_no_shows = social_learn_wallets.student_no_shows + 1, updated_at = now()`,
        [r.student_id],
      );
    }
    const tutorSilent = await this.db.query(`SELECT * FROM social_lesson_requests WHERE status = 'pending_tutor' AND objection_until < now()`);
    for (const r of tutorSilent.rows) {
      await this.db.query(`UPDATE social_lesson_requests SET status = 'no_show_tutor', updated_at = now() WHERE id = $1`, [r.id]);
      await this.db.query(`UPDATE social_tutors SET no_show_count = no_show_count + 1 WHERE id = $1`, [r.tutor_id]);
    }
  }
}
