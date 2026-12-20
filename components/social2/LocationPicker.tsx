'use client';

import { useEffect, useMemo, useState } from 'react';
import { LocateFixed, MapPin } from 'lucide-react';
import { toast } from 'sonner';
import { errorMessage, sapi } from '@/lib/social2/api';
import { useData, useT } from '@/lib/social2/hooks';
import { useSocial } from './SocialContext';
import { Modal } from './ui';

/** Neighbourhood-level location. The exact address is never stored or shown. */
export function LocationPicker({ open, onClose, onSaved }: { open: boolean; onClose: () => void; onSaved?: (district: string) => void }) {
  const { t } = useT();
  const { me, setMe, refresh } = useSocial();
  const { data: tax } = useData('taxonomy', () => sapi.taxonomy());
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => setQ(''), [open]);
  const groups = useMemo(() => {
    const out = new Map<string, string[]>();
    for (const l of tax?.locations ?? []) {
      if (q && !l.district.toLocaleLowerCase('tr-TR').includes(q.toLocaleLowerCase('tr-TR'))) continue;
      out.set(l.city, [...(out.get(l.city) ?? []), l.district]);
    }
    return [...out.entries()];
  }, [tax, q]);

  const save = async (district: string) => {
    setBusy(true);
    try {
      const m = await sapi.updateMe({ district });
      setMe(m);
      onSaved?.(district);
      onClose();
      void refresh();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const nearest = () => {
    if (!navigator.geolocation || !tax) return toast.error(t('Location isn’t available on this device.', 'Bu cihazda konum alınamıyor.'));
    navigator.geolocation.getCurrentPosition(
      () => toast.info(t('Choose your neighbourhood from the list.', 'Listeden semtini seç.')),
      () => toast.error(t('Location permission was denied.', 'Konum izni verilmedi.')),
    );
  };

  return (
    <Modal open={open} onClose={onClose} title={t('Your neighbourhood', 'Semtin')}>
      <p className="g-muted g-small" style={{ marginBottom: 12 }}>
        {t(
          'Used to show distances like “~3 km”. Only the neighbourhood is saved — never your address, and nobody sees your location.',
          '“~3 km” gibi mesafeleri göstermek için. Yalnızca semt kaydedilir; adresin hiç tutulmaz, konumunu kimse görmez.',
        )}
      </p>
      <div className="g-row" style={{ marginBottom: 12 }}>
        <div className="g-input-wrap g-grow">
          <MapPin size={17} />
          <input className="g-input" placeholder={t('Search neighbourhood', 'Semt ara')} value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <button className="g-btn g-btn-soft" onClick={nearest} type="button">
          <LocateFixed size={17} />
          <span className="g-hide-mobile">{t('Use my location', 'Konumumu kullan')}</span>
        </button>
      </div>
      <div style={{ display: 'grid', gap: 14 }}>
        {groups.map(([city, districts]) => (
          <div key={city}>
            <div className="g-kicker" style={{ marginBottom: 8 }}>{city}</div>
            <div className="g-chips">
              {districts.map((d) => (
                <button key={d} className={`g-chip ${me?.district === d ? 'on' : ''}`} disabled={busy} onClick={() => void save(d)}>
                  {d}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Modal>
  );
}
