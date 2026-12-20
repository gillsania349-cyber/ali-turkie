'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { BadgeCheck, Bell, Camera, Check, ChevronRight, Download, Lock, MapPin, MessageCircle, Palette, Palmtree, Search, ShieldCheck, Trash2, UserRound, Users, X } from 'lucide-react';
import { toast } from 'sonner';
import { errorMessage, sapi } from '@/lib/social2/api';
import { useData, useDebounced, useT } from '@/lib/social2/hooks';
import type { Me, NotifPref, Person } from '@/lib/social2/types';
import { useSocial } from '@/components/social2/SocialContext';
import { LocationPicker } from '@/components/social2/LocationPicker';
import { PhoneVerify } from '@/components/social2/PhoneVerify';
import { Avatar, LoginWall, Modal, Spinner, Switch, useConfirm } from '@/components/social2/ui';
import { useLocale } from '@/contexts/LocaleContext';

import ThemedDateInput from '@/components/ui/ThemedDateInput';
type Section = 'profile' | 'privacy' | 'account' | 'notifications' | 'messages' | 'seller' | 'appearance' | 'data';

const COUNTRIES: [string, string, string][] = [
  ['TR', 'Türkiye', 'Türkiye'],
  ['DE', 'Germany', 'Almanya'],
  ['NL', 'Netherlands', 'Hollanda'],
  ['GB', 'United Kingdom', 'Birleşik Krallık'],
  ['FR', 'France', 'Fransa'],
  ['AZ', 'Azerbaijan', 'Azerbaycan'],
  ['US', 'United States', 'ABD'],
  ['XX', 'Other', 'Diğer'],
];

function ProfileSection({ me, save }: { me: Me; save: (b: Record<string, unknown>) => Promise<void> }) {
  const { t } = useT();
  const [name, setName] = useState(me.display_name);
  const [username, setUsername] = useState(me.username);
  const [bio, setBio] = useState(me.bio ?? '');
  const [uploading, setUploading] = useState(false);
  const [loc, setLoc] = useState(false);
  return (
    <div className="g-stack" style={{ gap: 16 }}>
      <div className="g-row" style={{ gap: 16 }}>
        <Avatar person={me} size={76} />
        <label className="g-btn g-btn-soft">
          <Camera size={16} /> {uploading ? t('Uploading…', 'Yükleniyor…') : t('Change photo', 'Fotoğrafı değiştir')}
          <input
            type="file"
            accept="image/*"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              setUploading(true);
              try {
                const r = await sapi.upload(f);
                if (r.url) await save({ avatar_url: r.url });
              } catch (err) {
                toast.error(errorMessage(err));
              } finally {
                setUploading(false);
              }
            }}
          />
        </label>
      </div>
      <div className="g-field">
        <label className="g-label">{t('Name', 'Ad')}</label>
        <input className="g-input" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
      </div>
      <div className="g-field">
        <label className="g-label">{t('Username', 'Kullanıcı adı')}</label>
        <div className="g-input-wrap">
          <span className="g-input-affix">@</span>
          <input className="g-input affixed" value={username} onChange={(e) => setUsername(e.target.value.toLowerCase())} maxLength={24} />
        </div>
        <span className="g-help">{t('3–24 letters, numbers, dots or underscores.', '3–24 harf, rakam, nokta ya da alt çizgi.')}</span>
      </div>
      <div className="g-field">
        <label className="g-label">{t('Bio', 'Biyografi')}</label>
        <textarea className="g-textarea" rows={3} maxLength={300} value={bio} onChange={(e) => setBio(e.target.value)} />
      </div>
      <div className="g-field">
        <label className="g-label">{t('Location', 'Konum')}</label>
        <div className="g-between g-input" style={{ height: 'auto', padding: '8px 8px 8px 12px' }}>
          <span className={me.district ? '' : 'g-muted'}>
            <MapPin size={15} style={{ verticalAlign: -2 }} /> {me.district ? `${me.district}, ${me.city}` : t('Not set', 'Seçilmedi')}
          </span>
          <button type="button" className="g-btn g-btn-soft g-btn-sm" onClick={() => setLoc(true)}>
            {t('Change', 'Değiştir')}
          </button>
        </div>
        <span className="g-help">{t('Only your neighbourhood is shown, never your address.', 'Yalnızca semtin görünür, adresin asla.')}</span>
      </div>
      <button className="g-btn g-btn-ink" style={{ alignSelf: 'flex-start' }} onClick={() => void save({ display_name: name, username, bio })}>
        {t('Save profile', 'Profili kaydet')}
      </button>
      <LocationPicker open={loc} onClose={() => setLoc(false)} />
    </div>
  );
}

function NotificationsSection({ me, save }: { me: Me; save: (b: Record<string, unknown>) => Promise<void> }) {
  const { t } = useT();
  const prefs = me.notif_prefs;
  const rows: [NotifPref, string, string, string, string][] = [
    ['swap_offers', 'New swap offers', 'Yeni takas teklifleri', 'When someone offers a swap for your item', 'Parçana takas teklifi gelince'],
    ['price_drops', 'Price drops on my favourites', 'Favorilerimde fiyat düşüşü', 'When an item you liked gets cheaper', 'Beğendiğin ürün ucuzlayınca'],
    ['lives', 'People I follow go live', 'Takip ettiklerim canlı yayına başladığında', 'So you don’t miss a live sale', 'Canlı satışı kaçırma diye'],
    ['shopping_messages', 'Shopping messages', 'Alışveriş mesajları', 'Chats about listings, orders and swaps', 'İlan, sipariş ve takas sohbetleri'],
    ['personal_messages', 'Personal messages', 'Kişisel mesajlar', 'Chats with people', 'Kişilerle sohbetler'],
    ['marketing_email', 'Campaigns and suggestions (email)', 'Kampanya ve öneriler (e-posta)', 'At most once a week', 'Haftada en fazla bir kez'],
  ];
  return (
    <div className="g-card">
      {rows.map(([k, en, tr, enSub, trSub], i) => (
        <div key={k} className="g-switch-row" style={{ padding: '12px 16px', borderTop: i ? undefined : 0 }}>
          <span>
            <b>{t(en, tr)}</b>
            <small>{t(enSub, trSub)}</small>
          </span>
          <Switch checked={prefs?.[k] ?? k !== 'marketing_email'} onChange={(v) => void save({ notif_prefs: { [k]: v } })} label={t(en, tr)} />
        </div>
      ))}
    </div>
  );
}

function MessagesSection({ me, save }: { me: Me; save: (b: Record<string, unknown>) => Promise<void> }) {
  const { t } = useT();
  const { confirm, confirmNode } = useConfirm();
  const policies: ['requests' | 'following' | 'none', string, string][] = [
    ['requests', t('They land in message requests (recommended)', 'Mesaj isteklerine düşsün (önerilen)'), t('You decide whether to reply.', 'Yanıtlayıp yanıtlamamaya sen karar verirsin.')],
    ['following', t('Only people I follow can write', 'Sadece takip ettiklerim yazabilsin'), t('Others can still ask public questions on your listings.', 'Diğerleri yine de ilanlarına herkese açık soru sorabilir.')],
    ['none', t('No one can start a new chat', 'Kimse yeni sohbet başlatamasın'), t('Existing chats, orders and swaps stay open.', 'Mevcut sohbetler, siparişler ve takaslar açık kalır.')],
  ];
  return (
    <div className="g-stack" style={{ gap: 22 }}>
      <section>
        <h3 className="g-section-title">{t('Messages from people you don’t know', 'Tanımadığın kişilerin mesajları')}</h3>
        <div className="g-stack" style={{ gap: 8, marginTop: 10 }} role="radiogroup">
          {policies.map(([k, title, sub]) => (
            <button key={k} className="g-radio-card" role="radio" aria-checked={(me.message_policy ?? 'requests') === k} onClick={() => void save({ message_policy: k })}>
              <span className="g-radio-dot" />
              <span>
                <b style={{ display: 'block' }}>{title}</b>
                <span className="g-small g-muted">{sub}</span>
              </span>
            </button>
          ))}
        </div>
        <p className="g-help" style={{ marginTop: 8 }}>
          <ShieldCheck size={12} style={{ verticalAlign: -1 }} />{' '}
          {t('Phone numbers and IBANs are hidden in shopping chats and in messages from strangers.', 'IBAN ve telefon numaraları alışveriş sohbetlerinde ve tanımadığın kişilerden gelince gizli görünür.')}
        </p>
      </section>
      <section>
        <div className="g-switch-row" style={{ borderTop: 0 }}>
          <span>
            <b>{t('Don’t take messages about my listings', 'İlanlarım hakkında mesaj alma')}</b>
            <small>
              {t(
                'Buyers can’t message you about your listings; they ask public questions instead. Offers, swap offers and chats after a purchase stay open. Hand delivery is turned off.',
                'Alıcılar ilanların için sana yazamaz; bunun yerine herkese açık soru sorarlar. Teklifler, takas teklifleri ve satın aldıktan sonraki sohbet açık kalır. Elden teslim kapanır.',
              )}
            </small>
          </span>
          <Switch
            checked={me.no_listing_messages}
            onChange={async (v) => {
              if (v) {
                const { count } = await sapi.handCount();
                if (
                  count > 0 &&
                  !(await confirm({
                    title: t('Turn off hand delivery?', 'Elden teslim kapansın mı?'),
                    body: t(`Hand delivery will be turned off on ${count} listing${count === 1 ? '' : 's'}. Hand-delivery orders already in progress continue.`, `${count} ilanında elden teslim kapanacak. Süren elden teslim siparişleri devam eder.`),
                    ok: t('Turn on', 'Aç'),
                  }))
                )
                  return;
              }
              await save({ no_listing_messages: v });
            }}
            label=""
          />
        </div>
      </section>
      {confirmNode}
    </div>
  );
}

function SellerSection({ me, save }: { me: Me; save: (b: Record<string, unknown>) => Promise<void> }) {
  const { t } = useT();
  const info = me.seller_info;
  const [name, setName] = useState(info?.legal_name ?? '');
  const [tckn, setTckn] = useState('');
  const [iban, setIban] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    await save({ seller_info: { legal_name: name, ...(tckn ? { tckn } : {}), ...(iban ? { iban } : {}) } });
    setTckn('');
    setIban('');
    setBusy(false);
  };
  return (
    <div className="g-stack" style={{ gap: 16 }}>
      <p className="g-note blue">
        <ShieldCheck size={15} />
        <span>
          {t(
            'Your ID number is needed by law to verify sellers and for invoices and tax records; your IBAN is needed to send your sales money only to an account in your own name. Neither is ever shown to buyers.',
            'Kimlik numarası yasal olarak satıcıyı doğrulamak ve fatura/vergi kaydı için; IBAN satış paranı yalnız senin adına açılmış hesaba göndermek için gerekir. İkisi de alıcılara asla gösterilmez.',
          )}
        </span>
      </p>
      {info?.complete && <span className="g-status ok" style={{ alignSelf: 'flex-start' }}>{t('Seller details complete', 'Satıcı bilgilerin tamam')}</span>}
      <div className="g-field">
        <label className="g-label">{t('Full name (as on your ID)', 'Ad soyad (kimlikteki gibi)')}</label>
        <input className="g-input" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoComplete="name" />
      </div>
      <div className="g-field">
        <label className="g-label">{t('ID number (TC kimlik no)', 'TC kimlik numarası')}</label>
        <input className="g-input" inputMode="numeric" maxLength={11} value={tckn} onChange={(e) => setTckn(e.target.value.replace(/\D/g, ''))} placeholder={info?.tckn_masked ?? '•••••••••••'} />
        {info?.tckn_masked && <span className="g-help">{t('Saved. Type a new one only to change it.', 'Kayıtlı. Değiştirmek istersen yenisini yaz.')}</span>}
      </div>
      <div className="g-field">
        <label className="g-label">IBAN</label>
        <input className="g-input" maxLength={32} value={iban} onChange={(e) => setIban(e.target.value.toUpperCase())} placeholder={info?.iban_masked ?? 'TR00 0000 0000 0000 0000 0000 00'} autoComplete="off" />
        <span className="g-help">{t('The account must be in your own name.', 'Hesap senin adına olmalı.')}</span>
      </div>
      <button className="g-btn g-btn-ink" style={{ alignSelf: 'flex-start' }} disabled={busy || !name.trim()} onClick={() => void submit()}>
        {t('Save seller details', 'Satıcı bilgilerini kaydet')}
      </button>
    </div>
  );
}

function AppearanceSection() {
  const { t, locale } = useT();
  const { setLocale } = useLocale();
  const { theme, setTheme } = useSocial();
  return (
    <div className="g-stack" style={{ gap: 16 }}>
      <section className="g-card g-card-pad g-between" style={{ flexWrap: 'wrap', gap: 12 }}>
        <span>
          <b style={{ display: 'block' }}>{t('Language', 'Dil')}</b>
          <span className="g-help">{t('Interface language. Posts, comments and item names people write aren’t translated.', 'Arayüz dili. Kullanıcıların yazdığı gönderi, yorum ve ürün adları çevrilmez.')}</span>
        </span>
        <div className="g-seg">
          <button role="tab" aria-selected={locale === 'tr'} onClick={() => setLocale('tr')} style={{ height: 34, padding: '0 14px' }}>
            Türkçe
          </button>
          <button role="tab" aria-selected={locale === 'en'} onClick={() => setLocale('en')} style={{ height: 34, padding: '0 14px' }}>
            English
          </button>
        </div>
      </section>
      <section className="g-card g-card-pad g-between" style={{ flexWrap: 'wrap', gap: 12 }}>
        <b>{t('Theme', 'Tema')}</b>
        <div className="g-seg">
          {(
            [
              ['light', t('Light', 'Açık')],
              ['dark', t('Dark', 'Koyu')],
              ['system', t('System', 'Sistem')],
            ] as const
          ).map(([k, label]) => (
            <button key={k} role="tab" aria-selected={theme === k} onClick={() => setTheme(k)} style={{ height: 34, padding: '0 14px' }}>
              {label}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

function PeoplePicker({ open, initial, onClose, onSave }: { open: boolean; initial: Person[]; onClose: () => void; onSave: (ids: string[]) => void }) {
  const { t } = useT();
  const [q, setQ] = useState('');
  const [chosen, setChosen] = useState<Person[]>(initial);
  const deb = useDebounced(q, 200);
  const [found, setResults] = useState<Person[]>([]);
  const results = deb.trim() ? found : [];
  useEffect(() => {
    if (!deb.trim()) return;
    sapi.search(deb).then((r) => setResults(r.people)).catch(() => {});
  }, [deb]);
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('People who can see my sales', 'Satışlarımı görebilecek kişiler')}
      footer={
        <button className="g-btn g-btn-ink" onClick={() => onSave(chosen.map((c) => c.id))}>
          {t('Save', 'Kaydet')}
        </button>
      }
    >
      <div className="g-chips" style={{ marginBottom: 12 }}>
        {chosen.map((c) => (
          <span key={c.id} className="g-chip outline pill">
            @{c.username}
            <button onClick={() => setChosen(chosen.filter((x) => x.id !== c.id))} aria-label={t('Remove', 'Kaldır')}>
              <X size={13} />
            </button>
          </span>
        ))}
        {!chosen.length && <span className="g-muted g-small">{t('Nobody chosen yet.', 'Henüz kimse seçilmedi.')}</span>}
      </div>
      <div className="g-input-wrap">
        <Search size={17} />
        <input className="g-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Search people', 'Kişi ara')} />
      </div>
      <div style={{ marginTop: 8 }}>
        {results.map((p) => (
          <button key={p.id} className="g-person-row" style={{ width: '100%' }} onClick={() => !chosen.some((c) => c.id === p.id) && setChosen([...chosen, p])}>
            <Avatar person={p} size={36} />
            <span className="g-grow" style={{ textAlign: 'left' }}>
              <b>@{p.username}</b> <span className="g-muted g-small">{p.display_name}</span>
            </span>
            {chosen.some((c) => c.id === p.id) && <Check size={17} className="g-petrol" />}
          </button>
        ))}
      </div>
    </Modal>
  );
}

function PrivacySection({ me, save }: { me: Me; save: (b: Record<string, unknown>) => Promise<void> }) {
  const { t } = useT();
  const [picker, setPicker] = useState(false);
  const { data: requests, mutate } = useData(me.is_private ? 'follow-requests' : null, () => sapi.followRequests());
  const [vacation, setVacation] = useState(me.vacation_until ?? '');
  const options: ['profile' | 'chosen' | 'none', string, string][] = [
    ['profile', t('People who can see my profile', 'Profilimi görenler'), me.is_private ? t('Your profile is private, so only approved followers.', 'Profilin gizli; yalnızca onaylı takipçiler.') : t('Your profile is public, so everyone.', 'Profilin açık; herkes.')],
    ['chosen', t('People I choose', 'Seçtiğim kişiler'), me.sales_viewers.length ? me.sales_viewers.map((p) => `@${p.username}`).join(', ') : t('Pick people', 'Kişi seç')],
    ['none', t('No one', 'Kimse'), t('Buyers see only “Seller ★ rating”.', 'Alıcılar yalnızca “Satıcı ★ puan” görür.')],
  ];
  return (
    <div className="g-stack" style={{ gap: 22 }}>
      <section>
        <div className="g-switch-row" style={{ borderTop: 0 }}>
          <span>
            <b>{t('Private profile', 'Gizli profil')}</b>
            <small>{t('Only approved followers see your posts and items.', 'Gönderilerini ve eşyalarını yalnızca onayladığın takipçiler görür.')}</small>
          </span>
          <Switch checked={me.is_private} onChange={(v) => void save({ is_private: v })} label={t('Private profile', 'Gizli profil')} />
        </div>
        {me.is_private && !!requests?.length && (
          <div className="g-card" style={{ marginTop: 8 }}>
            <h4 className="g-kicker" style={{ padding: '12px 14px 4px' }}>{t('Follow requests', 'Takip istekleri')}</h4>
            {requests.map((r) => (
              <div key={r.id} className="g-person-row">
                <Avatar person={r} size={36} />
                <b className="g-grow">@{r.username}</b>
                <button
                  className="g-btn g-btn-ink g-btn-sm"
                  onClick={async () => {
                    await sapi.answerFollow(r.id, true);
                    mutate(requests.filter((x) => x.id !== r.id));
                  }}
                >
                  {t('Approve', 'Onayla')}
                </button>
                <button
                  className="g-btn g-btn-soft g-btn-sm"
                  onClick={async () => {
                    await sapi.answerFollow(r.id, false);
                    mutate(requests.filter((x) => x.id !== r.id));
                  }}
                >
                  {t('Remove', 'Sil')}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h3 className="g-section-title">{t('Who can see my sales', 'Satışlarımı kim görsün')}</h3>
        <p className="g-help" style={{ margin: '4px 0 12px' }}>
          {t(
            'Decides who sees your name on your listings. Listings stay in the Shop and search either way; when your name is hidden they don’t appear on your profile or in searches for your name.',
            'İlanlarında adını kimin göreceğini belirler. İlanlar her durumda Mağaza’da ve aramada kalır; adın gizliyse profilinde ve adınla yapılan aramalarda çıkmaz.',
          )}
        </p>
        <div className="g-stack" style={{ gap: 8 }} role="radiogroup">
          {options.map(([k, title, sub]) => (
            <button
              key={k}
              className="g-radio-card"
              role="radio"
              aria-checked={me.sales_visibility === k}
              onClick={() => (k === 'chosen' ? setPicker(true) : void save({ sales_visibility: k }))}
            >
              <span className="g-radio-dot" />
              <span>
                <b style={{ display: 'block' }}>{title}</b>
                <span className="g-small g-muted">{sub}</span>
              </span>
            </button>
          ))}
        </div>
        <p className="g-help" style={{ marginTop: 8 }}>
          <Lock size={12} style={{ verticalAlign: -1 }} /> {t('You can also hide your name on a single listing when you create or edit it.', 'İlan verirken ya da düzenlerken tek bir ilanda da adını gizleyebilirsin.')}
        </p>
      </section>

      <section>
        <div className="g-switch-row" style={{ borderTop: 0 }}>
          <span>
            <b>
              <Palmtree size={15} style={{ verticalAlign: -2 }} /> {t('Holiday mode', 'Tatil modu')}
            </b>
            <small>{t('Your listings stay visible but can’t be bought. Your swap listings are hidden.', 'İlanların görünür kalır ama satın alınamaz. Takas ilanların gizlenir.')}</small>
          </span>
          <Switch checked={Boolean(me.vacation_until)} onChange={(v) => void save({ vacation_until: v ? vacation || new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10) : null })} label="" />
        </div>
        {me.vacation_until && (
          <div className="g-row" style={{ marginTop: 6 }}>
            <span className="g-small">{t('Back on', 'Dönüş')}</span>
            <div style={{ width: 190 }}>
              <ThemedDateInput value={vacation || me.vacation_until || ''} min={new Date().toISOString().slice(0, 10)} onChange={setVacation} ariaLabel={t('Back on', 'Dönüş')} className="!h-9" />
            </div>
            <button className="g-btn g-btn-soft g-btn-sm" onClick={() => void save({ vacation_until: vacation })}>
              {t('Save', 'Kaydet')}
            </button>
          </div>
        )}
      </section>
      <PeoplePicker
        key={String(picker)}
        open={picker}
        initial={me.sales_viewers}
        onClose={() => setPicker(false)}
        onSave={async (ids) => {
          await save({ sales_visibility: 'chosen', sales_viewer_ids: ids });
          setPicker(false);
        }}
      />
    </div>
  );
}

function AccountSection({ me, save }: { me: Me; save: (b: Record<string, unknown>) => Promise<void> }) {
  const { t } = useT();
  const [loc, setLoc] = useState(false);
  return (
    <div className="g-stack" style={{ gap: 20 }}>
      <section className="g-card g-card-pad">
        <label className="g-label" htmlFor="set-country" style={{ display: 'block', marginBottom: 6 }}>
          {t('Country you live in', 'Yaşadığın ülke')}
        </label>
        <select id="set-country" className="g-select" value={me.country ?? 'TR'} onChange={(e) => void save({ country: e.target.value })}>
          {COUNTRIES.map(([code, en, tr]) => (
            <option key={code} value={code}>
              {t(en, tr)}
            </option>
          ))}
        </select>
        <p className="g-help" style={{ marginTop: 6 }}>
          {t(
            'Selling and swapping are open only to people living in Türkiye. From abroad you can still post and order to an address in Türkiye.',
            'Satış ve takas yalnızca Türkiye’de yaşayanlara açıktır. Yurt dışındaysan da gönderi paylaşabilir, Türkiye’deki bir adrese sipariş verebilirsin.',
          )}
        </p>
      </section>
      <section className="g-between g-card g-card-pad">
        <span>
          <b style={{ display: 'block' }}>
            <MapPin size={15} style={{ verticalAlign: -2 }} /> {t('Neighbourhood', 'Semt')}
          </b>
          <span className="g-small g-muted">{me.district ? `${me.district}, ${me.city}` : t('Not set', 'Seçilmedi')}</span>
          <span className="g-help" style={{ display: 'block' }}>{t('Used for distances, “Near me” and hand delivery. Never your address.', 'Mesafe, “Yakınımda” ve elden teslim için. Asla adresin değil.')}</span>
        </span>
        <button className="g-btn g-btn-soft" onClick={() => setLoc(true)}>
          {t('Change', 'Değiştir')}
        </button>
      </section>
      <section className="g-card g-card-pad">
        <b style={{ display: 'block', marginBottom: 6 }}>
          <ShieldCheck size={15} style={{ verticalAlign: -2 }} /> {t('Phone', 'Telefon')}
        </b>
        {me.phone_verified ? (
          <p className="g-small">
            <span className="g-status ok">{t('Verified', 'Doğrulandı')}</span> <span className="g-muted">{me.phone_masked}</span>
          </p>
        ) : (
          <PhoneVerify compact />
        )}
        <p className="g-help" style={{ marginTop: 6 }}>{t('Your number is never shown to other people.', 'Numaran başkalarına asla gösterilmez.')}</p>
      </section>
      <section className="g-card g-card-pad">
        <div className="g-switch-row" style={{ borderTop: 0, padding: 0 }}>
          <span>
            <b>{t('Personal account', 'Kişisel hesap')}</b>
            <small>{t('Hides seller details (rating, sales) on your profile. You can switch any time.', 'Profilinde satıcı bilgilerini (puan, satış) gizler. İstediğin zaman değiştirebilirsin.')}</small>
          </span>
          <Switch checked={me.is_personal} onChange={(v) => void save({ is_personal: v })} label="" />
        </div>
      </section>
      <LocationPicker open={loc} onClose={() => setLoc(false)} />
    </div>
  );
}

function DataSection({ me }: { me: Me }) {
  const { t } = useT();
  const router = useRouter();
  return (
    <div className="g-stack" style={{ gap: 14 }}>
      <section className="g-card g-card-pad g-between">
        <span>
          <b style={{ display: 'block' }}>{t('Download my data', 'Verilerimi indir')}</b>
          <span className="g-help">{t('Your profile, items, orders and sales as a JSON file (KVKK).', 'Profilin, eşyaların, siparişlerin ve satışların JSON dosyası olarak (KVKK).')}</span>
        </span>
        <button
          className="g-btn g-btn-soft"
          onClick={async () => {
            const [items, orders, sales] = await Promise.all([sapi.items(), sapi.orders(), sapi.sales()]);
            const blob = new Blob([JSON.stringify({ profile: me, items, orders, sales, exported_at: new Date().toISOString() }, null, 2)], { type: 'application/json' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = `gedikpascha-${me.username}.json`;
            a.click();
            URL.revokeObjectURL(a.href);
          }}
        >
          <Download size={16} /> {t('Download', 'İndir')}
        </button>
      </section>
      <section className="g-card g-card-pad g-between">
        <span>
          <b style={{ display: 'block' }}>{t('Delete my account', 'Hesabımı sil')}</b>
          <span className="g-help">{t('Our support team closes the account and deletes your data after open orders finish.', 'Destek ekibimiz açık siparişler bitince hesabını kapatır ve verilerini siler.')}</span>
        </span>
        <button
          className="g-btn g-btn-danger"
          onClick={async () => {
            const r = await sapi.openSupport();
            await sapi.send(r.id, { body: t('I’d like to delete my account.', 'Hesabımı silmek istiyorum.') });
            router.push(`/social/messages?t=${r.id}`);
          }}
        >
          <Trash2 size={16} /> {t('Request deletion', 'Silme talebi gönder')}
        </button>
      </section>
      <p className="g-help">
        <Link className="g-link" href="/legal/privacy">
          {t('Privacy notice (KVKK)', 'Aydınlatma metni (KVKK)')}
        </Link>{' '}
        ·{' '}
        <Link className="g-link" href="/legal/terms">
          {t('Terms of use', 'Kullanım koşulları')}
        </Link>
      </p>
    </div>
  );
}

function SettingsInner() {
  const { t } = useT();
  const params = useSearchParams();
  const router = useRouter();
  const { me, meLoading, setMe } = useSocial();
  const section = (params.get('s') as Section) || 'profile';
  if (!meLoading && !me) return <LoginWall title={t('Settings', 'Ayarlar')} body={t('Log in to change your settings.', 'Ayarlarını değiştirmek için giriş yap.')} />;
  if (!me)
    return (
      <div style={{ display: 'grid', placeItems: 'center', height: 300 }}>
        <Spinner />
      </div>
    );
  const save = async (body: Record<string, unknown>) => {
    try {
      setMe(await sapi.updateMe(body));
      toast.success(t('Saved', 'Kaydedildi'));
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };
  const nav: [Section, React.ReactNode, string, string][] = [
    ['profile', <UserRound key="p" size={18} />, 'Profile', 'Profil'],
    ['privacy', <Lock key="r" size={18} />, 'Privacy', 'Gizlilik'],
    ['account', <MapPin key="a" size={18} />, 'Account', 'Hesap'],
    ['notifications', <Bell key="n" size={18} />, 'Notifications', 'Bildirimler'],
    ['messages', <MessageCircle key="m" size={18} />, 'Messages and safety', 'Mesajlar ve güvenlik'],
    ['seller', <BadgeCheck key="s" size={18} />, 'Seller details', 'Satıcı bilgileri'],
    ['appearance', <Palette key="l" size={18} />, 'Language and appearance', 'Dil ve görünüm'],
    ['data', <ShieldCheck key="d" size={18} />, 'Your data', 'Verilerim'],
  ];
  return (
    <div className="g-account">
      <header className="g-account-head">
        <div>
          <nav className="g-crumbs" aria-label={t('Breadcrumb', 'Konum')} style={{ marginBottom: 4 }}>
            <Link href="/social/account">{t('My account', 'Hesabım')}</Link>
            <ChevronRight size={13} />
            <span>{t('Settings', 'Ayarlar')}</span>
          </nav>
          <h1 style={{ fontSize: 28, fontWeight: 800 }}>{t('Settings', 'Ayarlar')}</h1>
        </div>
      </header>
      <aside className="g-account-nav">
        {nav.map(([k, icon, en, tr]) => (
          <button key={k} className={`g-account-link ${section === k ? 'on' : ''}`} onClick={() => router.push(`/social/settings?s=${k}`, { scroll: false })}>
            {icon} {t(en, tr)}
          </button>
        ))}
        <Link className="g-account-link" href="/social/exchange?tab=mine">
          <Users size={18} /> {t('Swap preferences', 'Takas tercihleri')}
        </Link>
      </aside>
      <main className="g-account-main">
        <div className="g-account-mobile-tabs g-chips scroll">
          {nav.map(([k, , en, tr]) => (
            <button key={k} className={`g-chip pill ${section === k ? 'on' : ''}`} onClick={() => router.push(`/social/settings?s=${k}`, { scroll: false })}>
              {t(en, tr)}
            </button>
          ))}
        </div>
        <h2 className="g-account-title">{t(nav.find((n) => n[0] === section)?.[2] ?? '', nav.find((n) => n[0] === section)?.[3] ?? '')}</h2>
        {section === 'profile' && <ProfileSection me={me} save={save} />}
        {section === 'account' && <AccountSection me={me} save={save} />}
        {section === 'privacy' && <PrivacySection me={me} save={save} />}
        {section === 'notifications' && <NotificationsSection me={me} save={save} />}
        {section === 'messages' && <MessagesSection me={me} save={save} />}
        {section === 'seller' && <SellerSection key={me.seller_info?.iban_masked ?? 'none'} me={me} save={save} />}
        {section === 'appearance' && <AppearanceSection />}
        {section === 'data' && <DataSection me={me} />}
      </main>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={null}>
      <SettingsInner />
    </Suspense>
  );
}
