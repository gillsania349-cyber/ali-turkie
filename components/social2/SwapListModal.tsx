'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { errorMessage, sapi } from '@/lib/social2/api';
import { useData, useT } from '@/lib/social2/hooks';
import type { Listing, SwapWants } from '@/lib/social2/types';
import { Modal, Switch } from './ui';
import { WantsEditor } from './WantsEditor';

/** Put an item up for swap: price, "also on sale", and what the owner accepts in return. */
export function SwapListModal({ item, onClose, onDone }: { item: (Listing & { state?: string }) | null; onClose: () => void; onDone: () => void }) {
  const { t } = useT();
  const { data: tax } = useData('taxonomy', () => sapi.taxonomy());
  // Parents remount this per item (key), so the fields start from the item.
  const [wants, setWants] = useState<SwapWants>(item?.swap_wants || { any: true });
  const [value, setValue] = useState(item ? String(item.swap_value || item.price || '') : '');
  const [alsoSell, setAlsoSell] = useState(item ? item.state !== 'kept' : true);
  return (
    <Modal
      open={Boolean(item)}
      onClose={onClose}
      title={t('Put up for swap', 'Takasa koy')}
      footer={
        <button
          className="g-btn g-btn-ink"
          disabled={!(Number(value) >= 20)}
          onClick={async () => {
            try {
              await sapi.swapList({ product_id: item!.id, swap_value: Number(value), wants, also_sell: alsoSell });
              toast.success(t('Your item is in Swap', 'Parçan Takas’ta'));
              onDone();
              onClose();
            } catch (e) {
              toast.error(errorMessage(e));
            }
          }}
        >
          {t('Put up for swap', 'Takasa koy')}
        </button>
      }
    >
      <div className="g-stack">
        <div className="g-field">
          <label className="g-label">{t('Price', 'Fiyat')} (₺)</label>
          <div className="g-input-wrap">
            <span className="g-input-affix">₺</span>
            <input className="g-input affixed" inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value.replace(/\D/g, ''))} />
          </div>
          <span className="g-help">{t('People see this price and can also buy it at this price.', 'Bu fiyat görünür; isteyen bu fiyattan satın da alabilir.')}</span>
        </div>
        <div className="g-switch-row" style={{ borderTop: 0, padding: 0 }}>
          <span>
            <b>{t('Also keep it on sale', 'Satışta da kalsın')}</b>
          </span>
          <Switch checked={alsoSell} onChange={setAlsoSell} label="" />
        </div>
        <b>{t('What do you accept in return?', 'Karşılığında ne kabul ediyorsun?')}</b>
        <WantsEditor value={wants} onChange={setWants} tax={tax} sameCategory={item?.category} />
      </div>
    </Modal>
  );
}
