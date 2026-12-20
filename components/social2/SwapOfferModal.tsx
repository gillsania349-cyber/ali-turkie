'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, Check, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { errorCode, errorMessage, sapi } from '@/lib/social2/api';
import { money, tCategory, tCondition, tType } from '@/lib/social2/format';
import { useT } from '@/lib/social2/hooks';
import type { Listing, SwapWants } from '@/lib/social2/types';
import { useSocial } from './SocialContext';
import { Modal, Spinner } from './ui';

export function useWantsText() {
  const { t, locale } = useT();
  return (w: SwapWants | null | undefined) => {
    if (!w || w.any) return t('Open to anything', 'Her şeye açık');
    const parts: string[] = [];
    if (w.categories?.length) parts.push(w.categories.map((c) => tCategory(c, locale)).join(', '));
    if (w.types?.length) parts.push(w.types.map((c) => tType(c, locale)).join(', '));
    if (w.sizes?.length) parts.push(`${t('size', 'beden')} ${w.sizes.join('/')}`);
    if (w.min || w.max) parts.push(`${w.min ? money(w.min, locale) : '₺0'}–${w.max ? money(w.max, locale) : '∞'}`);
    if (w.min_condition) parts.push(`${t('at least', 'en az')} ${tCondition(w.min_condition, locale).toLocaleLowerCase(locale)}`);
    return parts.join(' · ') || t('Open to anything', 'Her şeye açık');
  };
}

export function useFitReason() {
  const { t, locale } = useT();
  return (reason: string | null) => {
    if (!reason) return '';
    const [k, v] = reason.split(/:(.*)/);
    if (k === 'only') return t(`Only ${v}`, `Sadece ${v}`);
    if (k === 'size') return t(`Only size ${v}`, `Sadece ${v} beden/numara`);
    if (k === 'min') return t(`Value at least ${money(+v, locale)}`, `Değer en az ${money(+v, locale)}`);
    if (k === 'max') return t(`Value at most ${money(+v, locale)}`, `Değer en fazla ${money(+v, locale)}`);
    if (k === 'condition') return t(`At least “${tCondition(v, locale)}”`, `En az “${v}”`);
    return reason;
  };
}

export function SwapOfferModal({ listingId, open, onClose, onSent }: { listingId: string; open: boolean; onClose: () => void; onSent?: () => void }) {
  const { t, locale } = useT();
  const router = useRouter();
  const { refresh } = useSocial();
  const wantsText = useWantsText();
  const fitReason = useFitReason();
  const [form, setForm] = useState<Awaited<ReturnType<typeof sapi.swapForm>> | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [cash, setCash] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(null);
    setPicked([]);
    setCash('');
    setNote('');
    sapi
      .swapForm(listingId)
      .then(setForm)
      .catch((e) => {
        toast.error(errorMessage(e));
        onClose();
      });
  }, [open, listingId]); // eslint-disable-line react-hooks/exhaustive-deps

  const fitting = form?.parts.filter((p) => p.fit.ok) ?? [];
  const value = (p: Listing) => p.swap_value || p.price;
  const offeredValue = useMemo(() => (form?.parts.filter((p) => picked.includes(p.id)) ?? []).reduce((s, p) => Math.max(s, value(p)), 0), [form, picked]);
  const theirValue = form ? value(form.listing) : 0;
  const suggested = picked.length ? Math.max(0, Math.round((theirValue - offeredValue) / 10) * 10) : 0;

  const send = async () => {
    setBusy(true);
    try {
      await sapi.createSwapOffer({ listing_id: listingId, offered_ids: picked, cash_diff: Number(cash) || 0, note });
      toast.success(t('Swap offer sent', 'Takas teklifin gönderildi'), {
        action: { label: t('My offers', 'Tekliflerim'), onClick: () => router.push('/social/exchange?tab=offers') },
      });
      void refresh();
      onSent?.();
      onClose();
    } catch (e) {
      const code = errorCode(e);
      toast.error(
        code === 'daily_limit'
          ? t('You can send up to 5 swap offers a day.', 'Günde en fazla 5 takas teklifi gönderebilirsin.')
          : code === 'pending_exists'
            ? t('You already have an offer waiting on this item.', 'Bu ilana yanıt bekleyen bir teklifin var.')
            : errorMessage(e),
      );
    } finally {
      setBusy(false);
    }
  };

  const block = form?.block;
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="wide"
      title={t('Propose a swap', 'Takas öner')}
      footer={
        form && !block && fitting.length ? (
          <>
            <span className="g-muted g-small g-grow" style={{ alignSelf: 'center' }}>
              {picked.length
                ? t(`You give ${picked.length} item${picked.length > 1 ? 's (they pick one)' : ''}${Number(cash) ? ` + ${money(+cash, locale)}` : ''} · you get “${form.listing.title}”`, `${picked.length} parça veriyorsun${picked.length > 1 ? ' (biri seçilir)' : ''}${Number(cash) ? ` + ${money(+cash, locale)}` : ''} · “${form.listing.title}” alıyorsun`)
                : t('Choose up to 5 items; the owner picks one.', 'En fazla 5 parça seç; sahibi birini seçer.')}
            </span>
            <button className="g-btn g-btn-ink" disabled={!picked.length || busy} onClick={() => void send()}>
              {t('Send offer', 'Teklifi gönder')}
            </button>
          </>
        ) : undefined
      }
    >
      {!form ? (
        <div style={{ display: 'grid', placeItems: 'center', padding: 40 }}>
          <Spinner />
        </div>
      ) : (
        <div className="g-stack" style={{ gap: 16 }}>
          <Link href={`/social/product/${form.listing.id}`} className="g-swap-target" onClick={onClose}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={form.listing.images[0]} alt="" />
            <span className="g-grow">
              <b>{form.listing.title}</b>
              <span className="g-muted g-small" style={{ display: 'block' }}>
                {[tType(form.listing.type_name, locale), form.listing.size, tCondition(form.listing.condition, locale)].filter(Boolean).join(' · ')}
              </span>
              <b>{money(theirValue, locale)}</b>
            </span>
            <span className="g-text-btn g-small">{t('View listing ›', 'İlanı incele ›')}</span>
          </Link>
          <div className="g-note">
            <ArrowLeftRight size={16} />
            <span>
              <b>{t('Accepts in return:', 'Karşılığında kabul ettiği:')}</b> {wantsText(form.wants)}
            </span>
          </div>
          {block === 'followers_only' ? (
            <div className="g-note warn">{t('This person only takes swap offers from followers. Follow them to make an offer.', 'Bu kişi yalnızca takipçilerinden takas teklifi alıyor. Teklif için takip et.')}</div>
          ) : block === 'pending_exists' ? (
            <div className="g-note">{t('You already have an offer waiting on this item.', 'Bu ilana yanıt bekleyen bir teklifin var.')} <Link className="g-link" href="/social/exchange?tab=offers">{t('See it', 'Gör')}</Link></div>
          ) : block === 'daily_limit' ? (
            <div className="g-note warn">{t('You’ve sent 5 swap offers today. Try again tomorrow.', 'Bugün 5 takas teklifi gönderdin. Yarın tekrar dene.')}</div>
          ) : block ? (
            <div className="g-note warn">{t('This item isn’t open to swap offers right now.', 'Bu ilan şu an takas teklifi almıyor.')}</div>
          ) : !fitting.length ? (
            <div className="g-card g-card-pad" style={{ textAlign: 'center' }}>
              <p className="g-strong">{t('None of your items match what they accept.', 'Parçalarından hiçbiri şarta uymuyor.')}</p>
              <div className="g-row-wrap" style={{ justifyContent: 'center', marginTop: 12 }}>
                {form.listing.for_sale && (
                  <Link className="g-btn g-btn-ink" href={`/social/checkout?buy=${form.listing.id}`}>
                    {t(`Buy for ${money(form.listing.price, locale)}`, `${money(form.listing.price, locale)}’e satın al`)}
                  </Link>
                )}
                <Link className="g-btn g-btn-soft" href="/social/create?type=item">
                  <Plus size={16} /> {t('Add an item', 'Eşyama parça ekle')}
                </Link>
              </div>
            </div>
          ) : null}
          {!block && (
            <>
              <div className="g-between">
                <b>{t('Your items', 'Senin parçaların')}</b>
                {fitting.length > 1 && (
                  <button className="g-text-btn g-small" onClick={() => setPicked(fitting.filter((p) => !p.in_other_offer).slice(0, 5).map((p) => p.id))}>
                    {t('Add all that match', 'Şarta uyanların hepsini ekle')}
                  </button>
                )}
              </div>
              <div className="g-swap-parts">
                {form.parts.map((p) => {
                  const on = picked.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      className={`g-swap-part ${on ? 'on' : ''}`}
                      disabled={!p.fit.ok}
                      aria-pressed={on}
                      onClick={() => setPicked(on ? picked.filter((x) => x !== p.id) : picked.length >= 5 ? picked : [...picked, p.id])}
                    >
                      <span className="g-swap-part-img">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={p.images[0]} alt="" />
                        {on && (
                          <i>
                            <Check size={14} strokeWidth={3} />
                          </i>
                        )}
                      </span>
                      <span className="g-ellipsis g-strong" style={{ display: 'block', fontSize: 13.5 }}>{p.title}</span>
                      <span className="g-small">{money(value(p), locale)}</span>
                      {!p.fit.ok && <span className="g-xs g-brick">{fitReason(p.fit.reason)}</span>}
                      {p.fit.ok && p.in_other_offer && <span className="g-xs g-muted">{t('In another offer', 'Başka teklifte')}</span>}
                    </button>
                  );
                })}
                <Link href="/social/create?type=item" className="g-swap-part add">
                  <Plus size={22} />
                  <span className="g-small">{t('New item', 'Yeni parça')}</span>
                </Link>
              </div>
              <div className="g-field">
                <label className="g-label" htmlFor="swap-cash">
                  {t('Cash difference you add (optional)', 'Eklediğin nakit fark (isteğe bağlı)')}
                </label>
                <div className="g-row">
                  <div className="g-input-wrap g-grow">
                    <span className="g-input-affix">₺</span>
                    <input id="swap-cash" className="g-input affixed" inputMode="numeric" value={cash} onChange={(e) => setCash(e.target.value.replace(/\D/g, ''))} placeholder="0" />
                  </div>
                  {suggested > 0 && (
                    <button className="g-btn g-btn-soft" onClick={() => setCash(String(suggested))}>
                      {t(`Suggested: add ${money(suggested, locale)}`, `Önerilen fark: ${money(suggested, locale)} ekle`)}
                    </button>
                  )}
                </div>
              </div>
              <div className="g-field">
                <label className="g-label" htmlFor="swap-note">{t('Note (optional)', 'Not (isteğe bağlı)')}</label>
                <input id="swap-note" className="g-input" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('e.g. worn twice, box included', 'Örn. iki kez giyildi, kutusu var')} />
              </div>
            </>
          )}
        </div>
      )}
    </Modal>
  );
}
