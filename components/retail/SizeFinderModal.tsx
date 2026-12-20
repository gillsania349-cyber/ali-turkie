'use client';

import { FormEvent, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

const FIT_KEY = 'gp_fit';
const FIT_KID_KEY = 'gp_fit_kid';
const MYSIZE_KEY = 'gp_mysize';

const BRANDS = [
  { id: 'adimla', name: 'Adımla' },
  { id: 'pera', name: 'Pera Kundura' },
  { id: 'lila', name: 'Lila' },
  { id: 'kuzey', name: 'Kuzey Outdoor' },
  { id: 'nova', name: 'Nova Run' },
  { id: 'minik', name: 'Minik Adım' },
];

type Who = 'me' | 'kid';
type Mode = 'foot' | 'brand';
type Width = 'narrow' | 'regular' | 'wide';
type Pref = 'snug' | 'regular' | 'roomy';
type Gender = 'kadin' | 'erkek' | 'all';

type FitProfile = {
  foot?: number;
  refBrand?: string;
  refSize?: number;
  width: Width;
  pref?: Pref;
  gender?: Gender;
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}

function delKey(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

type Props = {
  open: boolean;
  onClose: () => void;
};

export default function SizeFinderModal({ open, onClose }: Props) {
  const [mounted, setMounted] = useState(false);
  const [who, setWho] = useState<Who>('me');
  const [mode, setMode] = useState<Mode>('foot');
  const [foot, setFoot] = useState('');
  const [brand, setBrand] = useState('adimla');
  const [size, setSize] = useState('40');
  const [width, setWidth] = useState<Width>('regular');
  const [pref, setPref] = useState<Pref>('regular');
  const [gender, setGender] = useState<Gender>('all');
  const [error, setError] = useState('');
  const [hasProfile, setHasProfile] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const kid = who === 'kid';
    const f = (kid ? loadJson<FitProfile | null>(FIT_KID_KEY, null) : loadJson<FitProfile | null>(FIT_KEY, null)) || ({} as Partial<FitProfile>);
    const nextMode: Mode = !kid && f.refBrand && !(f.foot && f.foot > 0) ? 'brand' : 'foot';
    setMode(nextMode);
    setFoot(f.foot && f.foot > 0 ? String(f.foot).replace('.', ',') : '');
    setBrand(f.refBrand || 'adimla');
    setSize(String(f.refSize || 40));
    setWidth(f.width || 'regular');
    setPref(f.pref || 'regular');
    setGender(f.gender || 'all');
    setError('');
    setHasProfile(kid ? !!(f.foot && f.foot > 0) : !!(f.foot && f.foot > 0) || !!(f.refBrand && f.refSize));
  }, [open, who]);

  useEffect(() => {
    if (!open) return;

    const scrollY = window.scrollY;
    const sb = Math.max(0, window.innerWidth - document.documentElement.clientWidth);
    const prevOverflow = document.body.style.overflow;
    const prevPadding = document.body.style.paddingRight;

    document.body.style.overflow = 'hidden';
    document.body.style.paddingRight = sb ? `${sb}px` : '';
    document.documentElement.classList.add('gp-modal-open');

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = prevPadding;
      document.documentElement.classList.remove('gp-modal-open');
      window.removeEventListener('keydown', onKey);
      window.scrollTo(0, scrollY);
    };
  }, [open, onClose]);

  if (!mounted || !open) return null;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (who === 'kid') {
      const cm = parseFloat(foot.replace(',', '.'));
      if (!(cm >= 10 && cm <= 25)) {
        setError("Please enter your child's foot length in cm (between 10 and 25).");
        return;
      }
      saveJson(FIT_KID_KEY, { foot: Math.round(cm * 10) / 10, width });
      onClose();
      return;
    }

    const f: FitProfile = { width, pref, gender };
    if (mode === 'foot') {
      const cm = parseFloat(foot.replace(',', '.'));
      if (!(cm >= 15 && cm <= 32)) {
        setError('Please enter your foot length in cm (between 15 and 32).');
        return;
      }
      f.foot = Math.round(cm * 10) / 10;
    } else {
      f.refBrand = brand;
      f.refSize = Number(size);
    }
    saveJson(FIT_KEY, f);
    const ms = loadJson<Record<string, unknown>>(MYSIZE_KEY, {});
    if (f.foot && f.foot > 0) ms.shoe = Math.round(1.5 * f.foot + 2);
    else if (f.refSize) ms.shoe = f.refSize;
    saveJson(MYSIZE_KEY, ms);
    onClose();
  };

  const clearProfile = () => {
    if (who === 'kid') delKey(FIT_KID_KEY);
    else {
      delKey(FIT_KEY);
      const ms = loadJson<Record<string, unknown>>(MYSIZE_KEY, {});
      delete ms.shoe;
      saveJson(MYSIZE_KEY, ms);
    }
    setHasProfile(false);
    setFoot('');
    setError('');
    onClose();
  };

  const modal = (
    <div
      className="gp-modal show"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ffTtl"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="gp-modal-box" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="gp-modal-x" onClick={onClose} aria-label="Close">
          ×
        </button>
        <div className="ff-kicker">Size Finder</div>
        <h3 id="ffTtl">Find your shoe size</h3>
        <p className="ff-sub">
          Tell us once — we recommend the right size on every shoe, based on how each model really fits.
        </p>

        <form onSubmit={onSubmit} noValidate>
          <div className="ff-seg ff-who" role="group" aria-label="Who is it for?">
            <label>
              <input type="radio" name="ffWho" value="me" checked={who === 'me'} onChange={() => setWho('me')} />
              <span>For me</span>
            </label>
            <label>
              <input type="radio" name="ffWho" value="kid" checked={who === 'kid'} onChange={() => setWho('kid')} />
              <span>For my child</span>
            </label>
          </div>

          {who === 'kid' ? (
            <p className="ff-kidnote">
              Measure your child&apos;s foot the same way. We add about 1 cm of growing room to every kids&apos; shoe.
            </p>
          ) : null}

          {who === 'me' ? (
            <div className="ff-tabs" role="group" aria-label="How do you want to start?">
              <button type="button" className={mode === 'foot' ? 'on' : undefined} onClick={() => setMode('foot')}>
                I measured my foot
              </button>
              <button type="button" className={mode === 'brand' ? 'on' : undefined} onClick={() => setMode('brand')}>
                I know my size in a brand
              </button>
            </div>
          ) : null}

          {who === 'kid' || mode === 'foot' ? (
            <div>
              <label className="ff-lbl" htmlFor="ffFoot">
                Foot length (cm)
              </label>
              <div className="ff-cm">
                <input
                  id="ffFoot"
                  className="gp-c-input"
                  inputMode="decimal"
                  maxLength={5}
                  placeholder="e.g. 26,5"
                  value={foot}
                  onChange={(e) => setFoot(e.target.value)}
                />
                <span>cm</span>
              </div>
              <ol className="ff-how">
                <li>Stand on a sheet of paper with your heel against the wall.</li>
                <li>Mark the tip of your longest toe.</li>
                <li>Measure from the wall to the mark. Measure both feet and use the longer one.</li>
              </ol>
            </div>
          ) : (
            <div className="ff-brand-row">
              <div>
                <label className="ff-lbl" htmlFor="ffBrand">
                  Brand
                </label>
                <select id="ffBrand" className="gp-c-input" value={brand} onChange={(e) => setBrand(e.target.value)}>
                  {BRANDS.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="ff-lbl" htmlFor="ffSize">
                  Your size there
                </label>
                <select id="ffSize" className="gp-c-input" value={size} onChange={(e) => setSize(e.target.value)}>
                  {Array.from({ length: 21 }, (_, i) => 26 + i).map((s) => (
                    <option key={s} value={s}>
                      EU {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <span className="ff-lbl">Foot width</span>
          <div className="ff-seg">
            {(
              [
                ['narrow', 'Narrow'],
                ['regular', 'Regular'],
                ['wide', 'Wide'],
              ] as const
            ).map(([v, label]) => (
              <label key={v}>
                <input type="radio" name="ffWidth" value={v} checked={width === v} onChange={() => setWidth(v)} />
                <span>{label}</span>
              </label>
            ))}
          </div>

          {who === 'me' ? (
            <>
              <span className="ff-lbl">How do you like your shoes to feel?</span>
              <div className="ff-seg">
                {(
                  [
                    ['snug', 'Snug'],
                    ['regular', 'Just right'],
                    ['roomy', 'Roomy'],
                  ] as const
                ).map(([v, label]) => (
                  <label key={v}>
                    <input type="radio" name="ffPref" value={v} checked={pref === v} onChange={() => setPref(v)} />
                    <span>{label}</span>
                  </label>
                ))}
              </div>

              <span className="ff-lbl">Which shoes should we show you?</span>
              <div className="ff-seg">
                {(
                  [
                    ['kadin', "Women's"],
                    ['erkek', "Men's"],
                    ['all', 'All'],
                  ] as const
                ).map(([v, label]) => (
                  <label key={v}>
                    <input
                      type="radio"
                      name="ffGender"
                      value={v}
                      checked={gender === v}
                      onChange={() => setGender(v)}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </>
          ) : null}

          {error ? (
            <div className="ff-err" role="alert">
              {error}
            </div>
          ) : null}

          <button type="submit" className="gp-btn-dark ff-submit">
            Show my sizes
          </button>

          {hasProfile ? (
            <button type="button" className="ff-clear" onClick={clearProfile}>
              {who === 'kid' ? "Remove my child's profile" : 'Remove my size profile'}
            </button>
          ) : null}

          <p className="ff-note">Saved only on this device.</p>
        </form>
      </div>
    </div>
  );

  const host = document.querySelector('.gp-retail') || document.body;
  return createPortal(modal, host);
}
