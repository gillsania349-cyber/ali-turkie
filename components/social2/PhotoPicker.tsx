'use client';

import { useRef, useState } from 'react';
import { Camera, Loader2, Plus, X } from 'lucide-react';
import { toast } from 'sonner';
import { errorMessage, sapi } from '@/lib/social2/api';
import { useT } from '@/lib/social2/hooks';

/**
 * Uploads photos (or a video) to the server and returns their URLs.
 * The first photo is the cover. Drag-and-drop and click both work.
 */
export function PhotoPicker({
  value,
  onChange,
  max = 8,
  accept = 'image/*',
  large = true,
  label,
}: {
  value: string[];
  onChange: (urls: string[]) => void;
  max?: number;
  accept?: string;
  large?: boolean;
  label?: string;
}) {
  const { t } = useT();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(0);
  const [drag, setDrag] = useState(false);

  const add = async (files: FileList | File[]) => {
    const list = [...files].slice(0, Math.max(0, max - value.length));
    if (!list.length) return;
    setBusy(list.length);
    const urls: string[] = [];
    for (const f of list) {
      if (f.size > 60 * 1024 * 1024) {
        toast.error(t('That file is too large (max 60 MB).', 'Dosya çok büyük (en fazla 60 MB).'));
        continue;
      }
      try {
        const r = await sapi.upload(f);
        if (r.url) urls.push(r.url);
        else toast.error(r.message || t('Upload isn’t available right now.', 'Yükleme şu an kullanılamıyor.'));
      } catch (e) {
        toast.error(errorMessage(e));
      }
      setBusy((b) => Math.max(0, b - 1));
    }
    onChange([...value, ...urls]);
  };

  const isVideo = (u: string) => /\.(mp4|mov|webm)(\?|$)/i.test(u) || u.includes('/video/');
  const picker = (
    <input
      ref={input}
      type="file"
      accept={accept}
      multiple={max > 1}
      hidden
      onChange={(e) => {
        if (e.target.files) void add(e.target.files);
        e.target.value = '';
      }}
    />
  );

  if (!value.length && large)
    return (
      <button
        type="button"
        className={`g-drop ${drag ? 'on' : ''}`}
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          void add(e.dataTransfer.files);
        }}
      >
        {busy ? <Loader2 size={30} style={{ animation: 'g-spin .7s linear infinite' }} /> : <Camera size={30} />}
        <b>{label ?? t('Add photos', 'Fotoğraf ekle')}</b>
        <span>{max > 1 ? t(`Drag & drop or click · up to ${max} · the first is the cover`, `Sürükle bırak ya da tıkla · en fazla ${max} · ilk fotoğraf kapak olur`) : t('Drag & drop or click', 'Sürükle bırak ya da tıkla')}</span>
        {picker}
      </button>
    );

  return (
    <div className="g-thumbs-edit">
      {value.map((u, i) => (
        <div key={u + i} className="g-thumb-edit">
          {isVideo(u) ? (
            <video src={u} muted />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={u} alt="" />
          )}
          {i === 0 && max > 1 && <span className="g-thumb-cover">{t('Cover', 'Kapak')}</span>}
          <button type="button" onClick={() => onChange(value.filter((_, k) => k !== i))} aria-label={t('Remove', 'Kaldır')}>
            <X size={14} />
          </button>
          {i > 0 && (
            <button type="button" className="g-thumb-first" onClick={() => onChange([u, ...value.filter((_, k) => k !== i)])}>
              {t('Make cover', 'Kapak yap')}
            </button>
          )}
        </div>
      ))}
      {Array.from({ length: busy }).map((_, i) => (
        <div key={`b${i}`} className="g-thumb-edit busy">
          <Loader2 size={22} style={{ animation: 'g-spin .7s linear infinite' }} />
        </div>
      ))}
      {value.length + busy < max && (
        <button type="button" className="g-thumb-edit add" onClick={() => input.current?.click()} aria-label={t('Add photo', 'Fotoğraf ekle')}>
          <Plus size={22} />
        </button>
      )}
      {picker}
    </div>
  );
}
