'use client';

import { useEffect, useState } from 'react';
import { Camera, X } from 'lucide-react';
import { toast } from 'sonner';
import { errorMessage, sapi } from '@/lib/social2/api';
import { ago } from '@/lib/social2/format';
import { useT } from '@/lib/social2/hooks';
import type { SwapDispute } from '@/lib/social2/types';
import { Modal, Spinner } from './ui';

const REASONS: [string, string, string][] = [
  ['not_received', 'Item not received', 'Parça gelmedi'],
  ['not_as_described', 'Not as described', 'Anlatıldığı gibi değil'],
  ['damaged', 'Arrived damaged', 'Hasarlı geldi'],
  ['wrong_item', 'Wrong item', 'Yanlış parça'],
  ['other', 'Something else', 'Başka bir sorun'],
];

/** Up to 6 evidence photos, uploaded as they are picked. */
function Evidence({ urls, onChange }: { urls: string[]; onChange: (u: string[]) => void }) {
  const { t } = useT();
  const [busy, setBusy] = useState(false);
  return (
    <div className="g-row-wrap" style={{ gap: 8 }}>
      {urls.map((u) => (
        <span key={u} className="g-evidence">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={u} alt="" />
          <button type="button" aria-label={t('Remove photo', 'Fotoğrafı kaldır')} onClick={() => onChange(urls.filter((x) => x !== u))}>
            <X size={12} />
          </button>
        </span>
      ))}
      {urls.length < 6 && (
        <label className="g-btn g-btn-soft g-btn-sm">
          {busy ? <Spinner size={14} /> : <Camera size={15} />} {t('Add photo', 'Fotoğraf ekle')}
          <input
            type="file"
            accept="image/*"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (!f) return;
              setBusy(true);
              try {
                const r = await sapi.upload(f);
                if (r.url) onChange([...urls, r.url]);
                else toast.error(r.message || t('Photo upload isn’t available right now.', 'Fotoğraf yükleme şu an kullanılamıyor.'));
              } catch (err) {
                toast.error(errorMessage(err));
              } finally {
                setBusy(false);
              }
            }}
          />
        </label>
      )}
    </div>
  );
}

/** Open a dispute for a swap, or follow an existing one (messages from both sides and the team). */
export function SwapDisputeModal({
  open,
  offerId,
  disputeId,
  onClose,
  onChanged,
}: {
  open: boolean;
  offerId: string;
  disputeId: string | null;
  onClose: () => void;
  onChanged: () => void;
}) {
  const { t, locale } = useT();
  const [d, setD] = useState<SwapDispute | null>(null);
  const [reason, setReason] = useState('not_received');
  const [text, setText] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open || !disputeId) return;
    sapi.swapDispute(disputeId).then(setD).catch((e) => toast.error(errorMessage(e)));
  }, [open, disputeId]);

  const submit = async () => {
    setBusy(true);
    try {
      const next = d
        ? await sapi.swapDisputeMessage(d.id, { body: text, image_urls: photos })
        : await sapi.swapOpenDispute(offerId, { reason, body: text, image_urls: photos });
      setD(next);
      setText('');
      setPhotos([]);
      if (!d) toast.success(t('Problem reported. Our team will look into it.', 'Sorun bildirildi. Ekibimiz inceleyecek.'));
      onChanged();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const who = (role: string) =>
    role === 'me' ? t('You', 'Sen') : role === 'staff' ? t('Gedikpascha support', 'Gedikpascha Destek') : t('The other side', 'Karşı taraf');
  const closed = d?.status === 'resolved';
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={d ? t('Swap problem', 'Takas sorunu') : t('Report a problem', 'Sorun bildir')}
      footer={
        closed ? null : (
          <button className="g-btn g-btn-ink" disabled={busy || (!d && text.trim().length < 10) || (!!d && !text.trim() && !photos.length)} onClick={() => void submit()}>
            {d ? t('Send', 'Gönder') : t('Report problem', 'Sorunu bildir')}
          </button>
        )
      }
    >
      {disputeId && !d ? (
        <div style={{ display: 'grid', placeItems: 'center', height: 120 }}>
          <Spinner />
        </div>
      ) : (
        <div className="g-stack" style={{ gap: 14 }}>
          {d ? (
            <>
              <p className="g-small">
                <span className={`g-status ${d.status === 'resolved' ? 'ok' : d.status === 'escalated' ? 'bad' : 'wait'}`}>
                  {d.status === 'resolved' ? t('Resolved', 'Çözüldü') : d.status === 'escalated' ? t('With senior team', 'Üst ekipte') : t('Open', 'Açık')}
                </span>{' '}
                {t(REASONS.find((r) => r[0] === d.reason)?.[1] ?? '', REASONS.find((r) => r[0] === d.reason)?.[2] ?? '')}
              </p>
              {d.resolution && (
                <p className="g-note petrol">
                  <b>{t('Resolution', 'Karar')}:</b> {d.resolution}
                </p>
              )}
              <ol className="g-dispute-log">
                {d.messages.map((m) => (
                  <li key={m.id} className={m.author.role}>
                    <span className="g-xs g-muted">
                      {who(m.author.role)} · {ago(m.at, locale)}
                    </span>
                    {m.body && <p>{m.body}</p>}
                    {m.image_urls.length > 0 && (
                      <div className="g-row-wrap" style={{ gap: 6 }}>
                        {m.image_urls.map((u) => (
                          <a key={u} href={u} target="_blank" rel="noreferrer" className="g-evidence">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={u} alt={t('Evidence', 'Kanıt')} />
                          </a>
                        ))}
                      </div>
                    )}
                  </li>
                ))}
              </ol>
            </>
          ) : (
            <div className="g-field">
              <label className="g-label">{t('What went wrong?', 'Sorun ne?')}</label>
              <div className="g-chips">
                {REASONS.map(([k, en, tr]) => (
                  <button key={k} type="button" className={`g-chip ${reason === k ? 'on' : ''}`} onClick={() => setReason(k)}>
                    {t(en, tr)}
                  </button>
                ))}
              </div>
            </div>
          )}
          {!closed && (
            <>
              <textarea
                className="g-textarea"
                rows={3}
                maxLength={1000}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={d ? t('Add a message…', 'Mesaj ekle…') : t('Tell us what happened (at least 10 characters)', 'Ne olduğunu anlat (en az 10 karakter)')}
              />
              <Evidence urls={photos} onChange={setPhotos} />
              <p className="g-help">{t('Photos of the item and the package help us decide faster.', 'Parçanın ve paketin fotoğrafları daha hızlı karar vermemize yardım eder.')}</p>
            </>
          )}
        </div>
      )}
    </Modal>
  );
}
