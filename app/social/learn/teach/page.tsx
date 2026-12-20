'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Info, Pause, Play } from 'lucide-react';
import { toast } from 'sonner';
import { errorMessage, sapi } from '@/lib/social2/api';
import { useData, useT } from '@/lib/social2/hooks';
import { useSocial } from '@/components/social2/SocialContext';
import { CAT_ICON, LearnTabs, TutorCard } from '@/components/social2/LearnShared';
import { LoginWall, Spinner, Switch } from '@/components/social2/ui';

const CATS: [string, string, string][] = [
  ['akademik', 'Academic', 'Akademik'],
  ['dil', 'Languages', 'Dil'],
  ['spor', 'Sport & health', 'Spor ve sağlık'],
  ['muzik', 'Music', 'Müzik'],
  ['sanat', 'Art', 'Sanat'],
  ['moda', 'Fashion & sewing', 'Moda ve dikiş'],
  ['gelisim', 'Personal growth', 'Kişisel gelişim'],
  ['yazilim', 'Software', 'Yazılım'],
];
const AGES: [string, string, string][] = [
  ['Çocuk', 'Child (6–12)', 'Çocuk (6–12)'],
  ['Genç', 'Teen (13–18)', 'Genç (13–18)'],
  ['Yetişkin', 'Adult', 'Yetişkin'],
];

export default function TeachPage() {
  const { t } = useT();
  const { me, meLoading } = useSocial();
  const { data, mutate } = useData(me ? 'learn-me' : null, () => sapi.learnMe());
  const [f, setF] = useState({ category: '', title: '', topics: '', bio: '', hourly_rate: '', online: true, in_person: false, first_free: false, age_groups: [] as string[], years: '' });
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const tu = data?.tutor;
    if (!tu) return;
    setF({
      category: tu.category,
      title: tu.title,
      topics: tu.topics.join(', '),
      bio: tu.bio ?? '',
      hourly_rate: tu.hourly_rate ? String(tu.hourly_rate) : '',
      online: tu.online,
      in_person: tu.in_person,
      first_free: tu.first_free,
      age_groups: tu.age_groups,
      years: tu.years ? String(tu.years) : '',
    });
  }, [data?.tutor]);
  if (!meLoading && !me) return <LoginWall title={t('Teach on Gedikpascha', 'Gedikpascha’da ders ver')} body={t('Log in to create a teacher profile.', 'Ders profili oluşturmak için giriş yap.')} />;
  if (!data)
    return (
      <div style={{ display: 'grid', placeItems: 'center', height: 300 }}>
        <Spinner />
      </div>
    );
  const save = async () => {
    setBusy(true);
    try {
      const tutor = await sapi.saveTutor({ ...f, hourly_rate: f.hourly_rate ? Number(f.hourly_rate) : null, years: Number(f.years) || 0 });
      mutate({ ...data, tutor });
      toast.success(t('Your teacher profile is live', 'Ders profilin yayında'));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const catLabel = (k: string) => {
    const c = CATS.find((x) => x[0] === k);
    return c ? t(c[1], c[2]) : k;
  };
  return (
    <div className="g-page">
      <LearnTabs />
      <div className="g-ph">
        <div>
          <h1>{data.tutor ? t('Your teacher profile', 'Ders profilin') : t('Create a teacher profile', 'Ders profili oluştur')}</h1>
          <p>{t('It shows only in Learn search, never on your social profile.', 'Yalnızca Öğren aramasında görünür, sosyal profilinde hiç görünmez.')}</p>
        </div>
        {data.tutor && (
          <Link className="g-btn g-btn-soft" href="/social/learn/requests?as=tutor">
            {t('Requests', 'Talepler')}
          </Link>
        )}
      </div>
      <div className="g-create">
        <div className="g-card g-card-pad g-create-form">
          {data.tutor && (
            <div className="g-switch-row" style={{ borderTop: 0, paddingTop: 0 }}>
              <span>
                <b>{data.tutor.paused ? t('Paused', 'Duraklatıldı') : t('Live in Learn', 'Öğren’de yayında')}</b>
                <small>{data.tutor.paused ? t('Students can’t find you or send requests.', 'Öğrenciler seni bulamaz ve talep gönderemez.') : t('Students can find you and send requests.', 'Öğrenciler seni bulabilir ve talep gönderebilir.')}</small>
              </span>
              <button
                className="g-btn g-btn-soft g-btn-sm"
                onClick={async () => {
                  const tutor = await sapi.pauseTutor(!data.tutor!.paused);
                  mutate({ ...data, tutor });
                }}
              >
                {data.tutor.paused ? <Play size={15} /> : <Pause size={15} />} {data.tutor.paused ? t('Resume', 'Devam et') : t('Pause', 'Duraklat')}
              </button>
            </div>
          )}
          <div className="g-field">
            <span className="g-label">{t('Category', 'Kategori')} *</span>
            <div className="g-chips">
              {CATS.map(([k, en, tr]) => (
                <button key={k} type="button" className={`g-chip ${f.category === k ? 'on' : ''}`} onClick={() => setF({ ...f, category: k })}>
                  {CAT_ICON[k]} {t(en, tr)}
                </button>
              ))}
            </div>
          </div>
          <div className="g-field">
            <label className="g-label">{t('What you teach, in one line', 'Ne öğrettiğin, tek satır')} *</label>
            <input className="g-input" maxLength={90} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder={t('e.g. Maths for LGS and YKS', 'Örn. LGS ve YKS matematik')} />
          </div>
          <div className="g-field">
            <label className="g-label">{t('Topics (comma separated)', 'Konular (virgülle ayır)')} *</label>
            <input className="g-input" value={f.topics} onChange={(e) => setF({ ...f, topics: e.target.value })} placeholder={t('Maths, Geometry, LGS', 'Matematik, Geometri, LGS')} />
          </div>
          <div className="g-field">
            <label className="g-label">{t('About you', 'Hakkında')}</label>
            <textarea className="g-textarea" rows={4} maxLength={1200} value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} />
          </div>
          <div className="g-grid-2">
            <div className="g-field">
              <label className="g-label">{t('Hourly rate (for information)', 'Saatlik ücret (bilgi amaçlı)')}</label>
              <div className="g-input-wrap">
                <span className="g-input-affix">₺</span>
                <input className="g-input affixed" inputMode="numeric" value={f.hourly_rate} onChange={(e) => setF({ ...f, hourly_rate: e.target.value.replace(/\D/g, '') })} />
              </div>
            </div>
            <div className="g-field">
              <label className="g-label">{t('Years of experience', 'Deneyim (yıl)')}</label>
              <input className="g-input" inputMode="numeric" value={f.years} onChange={(e) => setF({ ...f, years: e.target.value.replace(/\D/g, '') })} />
            </div>
          </div>
          <div className="g-field">
            <span className="g-label">{t('Age groups', 'Yaş grupları')}</span>
            <div className="g-chips">
              {AGES.map(([k, en, tr]) => (
                <button key={k} type="button" className={`g-chip ${f.age_groups.includes(k) ? 'on' : ''}`} onClick={() => setF({ ...f, age_groups: f.age_groups.includes(k) ? f.age_groups.filter((x) => x !== k) : [...f.age_groups, k] })}>
                  {t(en, tr)}
                </button>
              ))}
            </div>
          </div>
          <div className="g-toggles">
            <div className="g-switch-row">
              <span>
                <b>Online</b>
              </span>
              <Switch checked={f.online} onChange={(v) => setF({ ...f, online: v })} label="Online" />
            </div>
            <div className="g-switch-row">
              <span>
                <b>{t('Face to face', 'Yüz yüze')}</b>
                <small>{me?.district ? t(`Students see the distance from ${me.district}.`, `Öğrenciler ${me.district} semtine olan mesafeyi görür.`) : t('Set your neighbourhood in Settings so students see the distance.', 'Öğrenciler mesafeyi görsün diye Ayarlar’dan semtini seç.')}</small>
              </span>
              <Switch checked={f.in_person} onChange={(v) => setF({ ...f, in_person: v })} label="" />
            </div>
            <div className="g-switch-row">
              <span>
                <b>{t('First lesson free', 'İlk ders ücretsiz')}</b>
              </span>
              <Switch checked={f.first_free} onChange={(v) => setF({ ...f, first_free: v })} label="" />
            </div>
          </div>
          <p className="g-note">
            <Info size={15} /> {t('You agree the fee with each student; Gedikpascha doesn’t take part in lesson payments.', 'Ücreti her öğrenciyle sen konuşursun; Gedikpascha ders ödemesine karışmaz.')}
          </p>
          <div className="g-create-foot">
            <span />
            <button className="g-btn g-btn-ink g-btn-lg" disabled={busy || !f.category || !f.title || !f.topics} onClick={() => void save()}>
              {data.tutor ? t('Save', 'Kaydet') : t('Publish my profile', 'Profilimi yayınla')}
            </button>
          </div>
        </div>
        <aside className="g-create-preview">
          <b>{t('How students see you', 'Öğrenciler seni böyle görür')}</b>
          <div style={{ marginTop: 12 }}>
            <TutorCard
              catLabel={catLabel(f.category)}
              onOpen={() => {}}
              tutor={{
                id: 'preview',
                person: me ? { ...me } : null,
                initials: (me?.display_name || '?').split(/\s+/).map((x) => x.charAt(0)).slice(0, 2).join(''),
                category: f.category || 'akademik',
                title: f.title || t('Your one-line description', 'Tek satırlık açıklaman'),
                topics: f.topics.split(',').map((x) => x.trim()).filter(Boolean),
                bio: f.bio,
                hourly_rate: f.hourly_rate ? Number(f.hourly_rate) : null,
                online: f.online,
                in_person: f.in_person,
                first_free: f.first_free,
                age_groups: f.age_groups,
                years: Number(f.years) || 0,
                reply_minutes: data.tutor?.reply_minutes ?? null,
                rating_avg: data.tutor?.rating_avg ?? 0,
                rating_count: data.tutor?.rating_count ?? 0,
                reliability: null,
                paused: false,
                hue: data.tutor?.hue ?? 180,
                place: null,
                is_me: true,
              }}
            />
          </div>
        </aside>
      </div>
    </div>
  );
}
