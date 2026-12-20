'use client';

import { useState } from 'react';
import { Smartphone } from 'lucide-react';
import { toast } from 'sonner';
import { errorMessage, sapi } from '@/lib/social2/api';
import { useT } from '@/lib/social2/hooks';
import { useSocial } from './SocialContext';

/** SMS phone verification. The number is never shown to other people. */
export function PhoneVerify({ onDone, compact }: { onDone?: () => void; compact?: boolean }) {
  const { t } = useT();
  const { refresh } = useSocial();
  const [phone, setPhone] = useState('');
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [code, setCode] = useState('');
  const [devCode, setDevCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);

  const send = async () => {
    setBusy(true);
    try {
      const r = await sapi.phoneSend(phone);
      setDevCode(r.dev_code ?? null);
      setStep('code');
      setWait(30);
      const h = setInterval(() => setWait((w) => (w <= 1 ? (clearInterval(h), 0) : w - 1)), 1000);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const verify = async () => {
    setBusy(true);
    try {
      await sapi.phoneVerify(code);
      toast.success(t('Phone verified', 'Telefon doğrulandı'));
      await refresh();
      onDone?.();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={compact ? '' : 'g-card-soft'} style={compact ? {} : { padding: 14 }}>
      {!compact && (
        <p className="g-row g-strong" style={{ marginBottom: 6 }}>
          <Smartphone size={17} /> {t('Verify your phone', 'Telefonunu doğrula')}
        </p>
      )}
      <p className="g-help" style={{ marginBottom: 10 }}>{t('We send a 6-digit code by SMS. Nobody else sees your number.', 'SMS ile 6 haneli kod göndeririz. Numaranı kimse görmez.')}</p>
      {step === 'phone' ? (
        <div className="g-row">
          <div className="g-input-wrap g-grow">
            <span className="g-input-affix">+90</span>
            <input className="g-input" style={{ paddingLeft: 48 }} inputMode="tel" placeholder="5xx xxx xx xx" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <button className="g-btn g-btn-ink" disabled={busy || phone.replace(/\D/g, '').length < 10} onClick={() => void send()}>
            {t('Send code', 'Kod gönder')}
          </button>
        </div>
      ) : (
        <>
          <div className="g-row">
            <input className="g-input g-code-input" style={{ width: 160 }} inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} placeholder="••••••" autoFocus />
            <button className="g-btn g-btn-ink" disabled={busy || code.length !== 6} onClick={() => void verify()}>
              {t('Verify', 'Doğrula')}
            </button>
          </div>
          <div className="g-row" style={{ marginTop: 8, gap: 14 }}>
            <button className="g-text-btn g-small" disabled={wait > 0} onClick={() => void send()}>
              {wait ? t(`Resend in ${wait}s`, `${wait} sn sonra tekrar gönder`) : t('Resend code', 'Kodu tekrar gönder')}
            </button>
            <button className="g-text-btn muted g-small" onClick={() => setStep('phone')}>
              {t('Change number', 'Numarayı değiştir')}
            </button>
          </div>
          {devCode && <p className="g-help" style={{ marginTop: 6 }}>{t(`Test mode — code: ${devCode}`, `Test modu — kod: ${devCode}`)}</p>}
        </>
      )}
    </div>
  );
}
