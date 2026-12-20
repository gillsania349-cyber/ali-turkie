'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { GraduationCap, MapPin, Pause, Play, Search, X } from 'lucide-react';
import { toast } from 'sonner';
import { sapi } from '@/lib/social2/api';
import { useData, useDebounced, useT } from '@/lib/social2/hooks';
import type { Tutor } from '@/lib/social2/types';
import { useSocial } from '@/components/social2/SocialContext';
import { CAT_ICON, LearnTabs, RequestForm, TutorCard, TutorModal } from '@/components/social2/LearnShared';
import { LocationPicker } from '@/components/social2/LocationPicker';
import { Empty, Modal, Skeleton } from '@/components/social2/ui';

function SearchBox({ value, onSubmit, onTopic, onTutor, onCat }: { value: string; onSubmit: (q: string) => void; onTopic: (t: string) => void; onTutor: (id: string) => void; onCat: (k: string) => void }) {
  const { t, locale } = useT();
  const [q, setQ] = useState(value);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const deb = useDebounced(q, 180);
  const [sug, setSug] = useState<Awaited<ReturnType<typeof sapi.learnSuggest>> | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let alive = true;
    sapi.learnSuggest(deb).then((r) => alive && setSug(r)).catch(() => {});
    return () => {
      alive = false;
    };
  }, [deb]);
  useEffect(() => {
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);
  const rows: { label: React.ReactNode; run: () => void }[] = [];
  for (const x of sug?.topics ?? [])
    rows.push({ label: <><b>{x.topic}</b> <span className="g-muted g-small">· {t(`${x.count} teacher${x.count === 1 ? '' : 's'}`, `${x.count} hoca`)}</span></>, run: () => onTopic(x.topic) });
  for (const c of sug?.categories ?? []) rows.push({ label: <>{CAT_ICON[c.key]} {locale === 'tr' ? c.tr : c.en}</>, run: () => onCat(c.key) });
  for (const tu of sug?.tutors ?? []) rows.push({ label: <>{tu.person?.display_name} <span className="g-muted g-small">· {tu.title}</span></>, run: () => onTutor(tu.id) });
  const go = (i: number) => {
    setOpen(false);
    rows[i]?.run();
  };
  return (
    <div className="g-learn-search" ref={ref}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setOpen(false);
          if (active >= 0) go(active);
          else onSubmit(q.trim());
        }}
      >
        <Search size={19} />
        <input
          value={q}
          placeholder={t('Maths, English, pilates…', 'Matematik, İngilizce, pilates…')}
          aria-label={t('What do you want to learn?', 'Ne öğrenmek istiyorsun?')}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setActive((a) => Math.min(rows.length - 1, a + 1));
            }
            if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActive((a) => Math.max(-1, a - 1));
            }
            if (e.key === 'Escape') setOpen(false);
          }}
        />
        {q && (
          <button type="button" className="g-icon-btn" style={{ width: 32, height: 32 }} onClick={() => (setQ(''), onSubmit(''))} aria-label={t('Clear', 'Temizle')}>
            <X size={16} />
          </button>
        )}
        <button className="g-btn g-btn-ink">{t('Find', 'Hoca bul')}</button>
      </form>
      {open && rows.length > 0 && (
        <div className="g-search-pop" role="listbox">
          {!q && <h6>{t('Popular topics', 'Popüler konular')}</h6>}
          {rows.map((r, i) => (
            <button key={i} className="g-sp-item" data-active={i === active} style={i === active ? { background: 'var(--surface-2)' } : undefined} onClick={() => go(i)} role="option" aria-selected={i === active}>
              {r.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function LearnInner() {
  const { t, locale } = useT();
  const params = useSearchParams();
  const { me, requireAuth } = useSocial();
  const [q, setQ] = useState(params.get('q') ?? '');
  const [topic, setTopic] = useState(params.get('topic') ?? '');
  const [cat, setCat] = useState(params.get('cat') ?? '');
  const [online, setOnline] = useState(false);
  const [inPerson, setInPerson] = useState(false);
  const [nearby, setNearby] = useState(false);
  const [firstFree, setFirstFree] = useState(false);
  const [age, setAge] = useState('');
  const [sort, setSort] = useState('recommended');
  const [open, setOpen] = useState<string | null>(params.get('t'));
  const [request, setRequest] = useState<Tutor | null>(null);
  const [loc, setLoc] = useState(false);
  const [how, setHow] = useState(false);
  const key = `tutors:${me?.district ?? ''}:${q}:${topic}:${cat}:${online}:${inPerson}:${nearby}:${firstFree}:${age}:${sort}`;
  const { data } = useData(key, () =>
    sapi.tutors({ q, topic, cat, online: online ? '1' : '', in_person: inPerson ? '1' : '', nearby: nearby ? '1' : '', first_free: firstFree ? '1' : '', age, sort: nearby && sort === 'recommended' ? 'nearest' : sort }),
  );
  const { data: mine, mutate: setMine } = useData(me ? 'learn-me' : null, () => sapi.learnMe());
  const cats = data?.categories ?? [];
  const catLabel = (k: string) => {
    const c = cats.find((x) => x[0] === k);
    return c ? (locale === 'tr' ? c[1] : c[2]) : k;
  };
  return (
    <div className="g-page">
      <LearnTabs />
      <div className="g-ph" style={{ marginBottom: 8 }}>
        <div>
          <h1>
            {t('Learn', 'Öğren')} <small>{t('From maths to pilates, find the right teacher', 'Matematikten pilatese, sana uygun hocayı bul')}</small>
          </h1>
        </div>
        <button className="g-link" onClick={() => setHow(true)}>
          {t('How does it work?', 'Nasıl işler?')}
        </button>
      </div>
      {mine?.tutor ? (
        <p className="g-learn-teacher">
          <GraduationCap size={16} /> {mine.tutor.paused ? t('Your teacher profile is paused', 'Ders profilin duraklatıldı') : t('Your teacher profile is live', 'Ders profilin yayında')} ·{' '}
          <Link className="g-link" href="/social/learn/teach">
            {t('Edit', 'Düzenle')}
          </Link>{' '}
          ·{' '}
          <button
            className="g-link"
            onClick={async () => {
              const tutor = await sapi.pauseTutor(!mine.tutor!.paused);
              setMine({ ...mine, tutor });
              toast.success(tutor.paused ? t('Paused — you won’t appear in Learn', 'Duraklatıldı; Öğren’de görünmezsin') : t('Your profile is live again', 'Profilin yeniden yayında'));
            }}
          >
            {mine.tutor.paused ? (
              <>
                <Play size={13} style={{ verticalAlign: -2 }} /> {t('Resume', 'Devam et')}
              </>
            ) : (
              <>
                <Pause size={13} style={{ verticalAlign: -2 }} /> {t('Pause', 'Duraklat')}
              </>
            )}
          </button>{' '}
          ·{' '}
          <Link className="g-link" href="/social/learn/requests?as=tutor">
            {t('Requests', 'Talepler')}
          </Link>
        </p>
      ) : (
        <p className="g-learn-teacher">
          {t('Do you teach?', 'Ders mi veriyorsun?')}{' '}
          <Link className="g-link" href="/social/learn/teach">
            {t('Create a teacher profile ›', 'Ders profili oluştur ›')}
          </Link>
          <span className="g-help" style={{ display: 'block' }}>{t('It doesn’t show on your profile; only in Learn search.', 'Profilinde görünmez, yalnızca Öğren aramasında çıkarsın.')}</span>
        </p>
      )}
      <SearchBox
        key={topic || q}
        value={topic || q}
        onSubmit={(v) => {
          setTopic('');
          setQ(v);
        }}
        onTopic={(x) => {
          setQ('');
          setTopic(x);
        }}
        onTutor={setOpen}
        onCat={(k) => {
          setQ('');
          setTopic('');
          setCat(k);
        }}
      />
      {topic && (
        <div className="g-chip outline pill" style={{ marginTop: 10 }}>
          {t('Topic', 'Konu')}: <b>{topic}</b>
          <button onClick={() => setTopic('')} aria-label={t('Clear', 'Temizle')}>
            <X size={14} />
          </button>
        </div>
      )}
      <div className="g-chips scroll" style={{ margin: '16px 0 10px' }}>
        <button className={`g-chip ${!cat ? 'on' : ''}`} onClick={() => setCat('')}>
          {t('All', 'Tümü')}
        </button>
        {cats.map(([k, tr, en]) => (
          <button key={k} className={`g-chip ${cat === k ? 'on' : ''}`} onClick={() => setCat(cat === k ? '' : k)}>
            {CAT_ICON[k]} {locale === 'tr' ? tr : en}
          </button>
        ))}
      </div>
      <div className="g-between" style={{ flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
        <div className="g-chips scroll">
          <button className={`g-chip g-btn-sm ${online ? 'on' : ''}`} style={{ height: 30 }} onClick={() => setOnline(!online)}>
            Online
          </button>
          <button className={`g-chip ${inPerson ? 'on' : ''}`} style={{ height: 30 }} onClick={() => setInPerson(!inPerson)}>
            {t('Face to face', 'Yüz yüze')}
          </button>
          <button className="g-chip" style={{ height: 30 }} onClick={() => requireAuth() && setLoc(true)}>
            <MapPin size={13} /> {me?.district || t('Location', 'Konum')}
          </button>
          <button className={`g-chip ${nearby ? 'on' : ''}`} style={{ height: 30 }} onClick={() => (me?.district ? setNearby(!nearby) : requireAuth() && setLoc(true))}>
            {t('Near me', 'Yakınımda')}
          </button>
          <button className={`g-chip ${firstFree ? 'on' : ''}`} style={{ height: 30 }} onClick={() => setFirstFree(!firstFree)}>
            {t('First lesson free', 'İlk ders ücretsiz')}
          </button>
          <select className="g-select" style={{ height: 30, width: 140, fontSize: 13 }} value={age} onChange={(e) => setAge(e.target.value)} aria-label={t('Age', 'Yaş')}>
            <option value="">{t('Any age', 'Her yaş')}</option>
            <option value="Çocuk">{t('Child (6–12)', 'Çocuk (6–12)')}</option>
            <option value="Genç">{t('Teen (13–18)', 'Genç (13–18)')}</option>
            <option value="Yetişkin">{t('Adult', 'Yetişkin')}</option>
          </select>
        </div>
        <select className="g-select g-shop-sort" value={sort} onChange={(e) => setSort(e.target.value)} aria-label={t('Sort', 'Sırala')}>
          <option value="recommended">{t('Recommended', 'Önerilen')}</option>
          <option value="rating">{t('Top rated', 'En yüksek puan')}</option>
          <option value="price_asc">{t('Price: low to high', 'Ücret: artan')}</option>
          <option value="price_desc">{t('Price: high to low', 'Ücret: azalan')}</option>
          {me?.district && <option value="nearest">{t('Nearest', 'En yakın')}</option>}
        </select>
      </div>
      {!data ? (
        <div className="g-tutor-grid">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} h={300} r={18} />
          ))}
        </div>
      ) : (
        <>
          <p className="g-strong" style={{ marginBottom: 12 }}>
            {cat ? catLabel(cat) : topic || q ? `“${topic || q}”` : t('All teachers', 'Tüm hocalar')} · {t(`${data.items.length} teachers`, `${data.items.length} hoca`)}
          </p>
          {data.items.length === 0 ? (
            <Empty icon={<GraduationCap size={26} />} title={t('No teachers match', 'Bu seçimle hoca yok')} body={t('Try another topic or fewer filters.', 'Başka bir konu dene ya da filtreleri azalt.')} />
          ) : (
            <div className="g-tutor-grid">
              {data.items.map((tu) => (
                <TutorCard key={tu.id} tutor={tu} catLabel={catLabel(tu.category)} onOpen={() => setOpen(tu.id)} />
              ))}
            </div>
          )}
        </>
      )}
      <TutorModal id={open} onClose={() => setOpen(null)} onRequest={(tu) => (setOpen(null), setRequest(tu))} />
      {request && <RequestForm tutor={request} open onClose={() => setRequest(null)} preset={{ topic: topic || undefined, child: age === 'Çocuk' || age === 'Genç' }} />}
      <LocationPicker open={loc} onClose={() => setLoc(false)} />
      <Modal open={how} onClose={() => setHow(false)} title={t('How Learn works', 'Öğren nasıl işler?')}>
        <ul className="g-bullets">
          <li>{t('Find a teacher and send a lesson request. Lessons can be online or face to face, as you agree.', 'Hocayı bul, ders talebi gönder. Ders, anlaştığınız gibi online ya da yüz yüze olur.')}</li>
          <li>{t('Your first 10 different teachers are free to message. After that, ₺50 buys 10 more (₺5 per teacher). Credits never expire.', 'İlk 10 farklı hocaya yazmak ücretsiz. Sonra ₺50 ile 10 yeni hoca daha (hoca başı ₺5). Hakların süresi dolmaz.')}</li>
          <li>{t('If a teacher doesn’t reply within 48 hours or declines, your credit comes back.', 'Hoca 48 saat içinde yanıt vermez ya da reddederse hakkın geri gelir.')}</li>
          <li>{t('The free credits are tied to your verified phone number. Teachers never see it.', 'Ücretsiz haklar doğrulanmış telefon numarana bağlıdır. Hocalar numaranı görmez.')}</li>
          <li>{t('You agree the lesson fee with the teacher; Gedikpascha doesn’t take part in that payment.', 'Ders ücretini hocayla konuşursun; Gedikpascha bu ödemeye karışmaz.')}</li>
          <li>{t('After the lesson time both sides confirm whether it happened. Only then can you leave a review.', 'Ders saati geçince iki taraf da dersin yapılıp yapılmadığını onaylar. Yorum ancak ondan sonra yapılabilir.')}</li>
        </ul>
      </Modal>
    </div>
  );
}

export default function LearnPage() {
  return (
    <Suspense fallback={null}>
      <LearnInner />
    </Suspense>
  );
}
