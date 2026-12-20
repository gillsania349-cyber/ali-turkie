'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { advertisingApi, type AdCampaign } from '@/lib/advertising/api';
import { moneyTry } from '@/lib/advertising/packages';
import { useUi } from '@/components/i18n/UiText';

function statusClass(status: string) {
  if (status === 'live') return 'bg-green-100 text-green-800';
  if (status === 'pending_review' || status === 'pending_payment') return 'bg-amber-100 text-amber-900';
  if (status === 'rejected') return 'bg-red-100 text-red-800';
  if (status === 'ended') return 'bg-gray-100 text-gray-600';
  return 'bg-sky-100 text-sky-800';
}

function statusLabel(status: string, ui: (en: string, tr: string) => string) {
  if (status === 'live') return ui('Live', 'Canlı');
  if (status === 'pending_review') return ui('Awaiting admin review', 'Yönetici incelemesinde');
  if (status === 'pending_payment') return ui('Pending payment', 'Ödeme bekliyor');
  if (status === 'rejected') return ui('Rejected', 'Reddedildi');
  if (status === 'ended') return ui('Ended', 'Sona erdi');
  return status;
}

function targetLabel(c: AdCampaign, ui: (en: string, tr: string) => string) {
  if (c.targetType === 'brand') {
    return `${ui('Brand', 'Marka')}: ${c.brandName || c.brandId || '—'}`;
  }
  return `${ui('Product', 'Ürün')}: ${c.productName || c.productId || '—'}`;
}

export default function SellerCampaigns({ section }: { section: 'wholesale' | 'retail' }) {
  const ui = useUi();
  const [campaigns, setCampaigns] = useState<AdCampaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const advertiseHref = `/${section}/advertise`;

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const rows = await advertisingApi.myCampaigns();
      setCampaigns(rows.filter((c) => c.scope === section));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, [section]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="p-6 md:p-8">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[#0F172A]">
            {ui('Advertise & traffic', 'Tanıtım ve trafik')}
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            {ui(
              'Impressions, clicks, and customers reached for website Featured and managed Google / Meta / YouTube packages.',
              'Web sitesi Öne çıkan ve yönetilen Google / Meta / YouTube paketleri için gösterim, tıklama ve ulaşılan müşteriler.',
            )}
          </p>
        </div>
        <Link
          href={advertiseHref}
          className="rounded-xl bg-[#18181B] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#0F172A]"
        >
          {ui('Buy a package', 'Paket satın al')}
        </Link>
      </div>

      {error ? (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="rounded-xl border border-gray-200 bg-white p-10 text-center text-sm text-[#64748B]">
          {ui('Loading campaigns…', 'Kampanyalar yükleniyor…')}
        </div>
      ) : campaigns.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <p className="text-sm text-[#64748B]">
            {ui('No campaigns yet. Choose a package to promote a brand or product.', 'Henüz kampanya yok. Marka veya ürün tanıtmak için paket seçin.')}
          </p>
          <Link
            href={advertiseHref}
            className="mt-4 inline-block text-sm font-medium text-[#7A2E4A] hover:underline"
          >
            {ui('Browse packages', 'Paketlere göz at')}
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {campaigns.map((c) => (
            <article key={c.id} className="rounded-2xl border border-gray-200 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-[#0F172A]">
                      {c.packageName || c.packageId}
                    </h2>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusClass(c.status)}`}>
                      {statusLabel(c.status, ui)}
                    </span>
                    <span className="rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-xs font-medium text-[#475569]">
                      {c.method === 'featured'
                        ? ui('On website', 'Web sitesinde')
                        : ui('External ads', 'Dış reklamlar')}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-[#64748B]">
                    {targetLabel(c, ui)}
                    {c.startsAt && c.endsAt
                      ? ` · ${new Date(c.startsAt).toLocaleDateString()} → ${new Date(c.endsAt).toLocaleDateString()}`
                      : ''}
                  </p>
                  {c.channels?.length ? (
                    <p className="mt-1 text-xs text-[#94A3B8]">
                      {ui('Channels', 'Kanallar')}: {c.channels.join(', ')}
                    </p>
                  ) : null}
                  {c.status === 'pending_review' ? (
                    <p className="mt-2 text-xs font-medium text-amber-800">
                      {ui(
                        'Paid — waiting for admin to place Featured or go live on channels.',
                        'Ödendi — yönetici Öne çıkan yerleştirme veya kanal yayını bekleniyor.',
                      )}
                    </p>
                  ) : null}
                  {c.status === 'rejected' && c.rejectionReason ? (
                    <p className="mt-2 text-xs text-red-700">{c.rejectionReason}</p>
                  ) : null}
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-[#0F172A]">{moneyTry(c.priceTry)}</p>
                  {c.method === 'external' && c.status === 'live' ? (
                    <p className="text-xs text-[#64748B]">
                      {ui('Spend used', 'Kullanılan bütçe')}: {moneyTry(c.spendUsedTry)}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {[
                  { label: ui('Impressions', 'Gösterimler'), value: c.impressions },
                  { label: ui('Clicks', 'Tıklamalar'), value: c.clicks },
                  {
                    label: ui('Customers reached', 'Ulaşılan müşteriler'),
                    value: c.customers ?? Math.floor((c.visits || 0) * 0.35),
                  },
                ].map((m) => (
                  <div key={m.label} className="rounded-xl bg-[#FAFAFA] px-3 py-3">
                    <p className="text-xs text-[#94A3B8]">{m.label}</p>
                    <p className="mt-1 text-lg font-semibold text-[#0F172A]">
                      {Number(m.value || 0).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
