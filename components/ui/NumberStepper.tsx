'use client';

import { useEffect, useRef, useState } from 'react';

type Props = {
  value: string | number;
  onChange: (value: string) => void;
  min?: number;
  max?: number;
  step?: number;
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  placeholder?: string;
  prefix?: string;
  suffix?: string;
  className?: string;
  inputClassName?: string;
};

function toNum(v: string | number, fallback = 0) {
  const n = typeof v === 'number' ? v : parseFloat(String(v));
  return Number.isFinite(n) ? n : fallback;
}

/** Quantity control with − / + buttons; hold a button to keep changing. */
export default function NumberStepper({
  value,
  onChange,
  min = 0,
  max,
  step = 1,
  required,
  disabled,
  readOnly,
  placeholder,
  prefix,
  suffix,
  className = '',
  inputClassName = '',
}: Props) {
  const latestRef = useRef(value);
  latestRef.current = value;
  const [focused, setFocused] = useState(false);
  // Clicking into a box that holds 0 keeps it empty until you type.
  const [hideZero, setHideZero] = useState(false);
  const isZero = Number(value) === 0 && String(value).trim() !== '';
  const holdRef = useRef<{ delay?: ReturnType<typeof setTimeout>; interval?: ReturnType<typeof setInterval> }>({});

  // +/- buttons always move in whole numbers (no decimals in the field).
  // Typing a decimal by hand is still allowed via the input.
  const buttonStep = step >= 1 ? Math.round(step) : 1;

  const clampWhole = (n: number) => {
    let next = Math.round(n);
    if (min != null) next = Math.max(Math.ceil(min), next);
    if (max != null) next = Math.min(Math.floor(max), next);
    return next;
  };

  const bump = (dir: -1 | 1) => {
    if (disabled || readOnly) return;
    const raw = String(latestRef.current ?? '').trim();
    const base = raw === '' ? min : toNum(latestRef.current, min);
    const next = String(clampWhole(base + dir * buttonStep));
    latestRef.current = next;
    onChange(next);
  };

  const stopHold = () => {
    if (holdRef.current.delay) clearTimeout(holdRef.current.delay);
    if (holdRef.current.interval) clearInterval(holdRef.current.interval);
    holdRef.current = {};
  };

  const startHold = (dir: -1 | 1) => {
    if (disabled || readOnly) return;
    stopHold();
    bump(dir);
    holdRef.current.delay = setTimeout(() => {
      holdRef.current.interval = setInterval(() => bump(dir), 60);
    }, 350);
  };

  useEffect(() => () => stopHold(), []);

  const current = toNum(value, min);
  const locked = disabled || readOnly;

  return (
    <div
      className={`flex h-[42px] overflow-hidden rounded-xl border border-gray-200 bg-white focus-within:ring-2 focus-within:ring-[#18181B] focus-within:border-transparent ${
        locked ? 'bg-gray-100' : ''
      } ${className}`}
    >
      <button
        type="button"
        aria-label="Decrease"
        disabled={locked || current <= min}
        onMouseDown={(e) => {
          e.preventDefault();
          startHold(-1);
        }}
        onMouseUp={stopHold}
        onMouseLeave={stopHold}
        onTouchStart={(e) => {
          e.preventDefault();
          startHold(-1);
        }}
        onTouchEnd={stopHold}
        onTouchCancel={stopHold}
        className="inline-flex w-11 shrink-0 select-none items-center justify-center border-r border-gray-200 text-lg font-semibold text-[#0F172A] transition-colors hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-40"
      >
        −
      </button>
      {prefix ? (
        <span className="flex items-center pl-2 text-sm text-[#64748B]">{prefix}</span>
      ) : null}
      <input
        type="number"
        inputMode="decimal"
        required={required}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        readOnly={readOnly}
        // A zero shows as a light placeholder, not a "0" to delete first (shown as typed while editing).
        value={isZero && (!focused || hideZero) ? '' : value}
        placeholder={placeholder ?? '0'}
        onFocus={() => {
          setFocused(true);
          setHideZero(isZero);
        }}
        onBlur={() => {
          setFocused(false);
          setHideZero(false);
        }}
        onChange={(e) => {
          setHideZero(false);
          onChange(e.target.value);
        }}
        className={`min-w-0 flex-1 border-0 bg-transparent px-2 text-center text-sm text-[#0F172A] outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${
          readOnly ? 'cursor-not-allowed' : ''
        } ${inputClassName}`}
      />
      {suffix ? (
        <span className="flex items-center pr-2 text-sm text-[#64748B]">{suffix}</span>
      ) : null}
      <button
        type="button"
        aria-label="Increase"
        disabled={locked || (max != null && current >= max)}
        onMouseDown={(e) => {
          e.preventDefault();
          startHold(1);
        }}
        onMouseUp={stopHold}
        onMouseLeave={stopHold}
        onTouchStart={(e) => {
          e.preventDefault();
          startHold(1);
        }}
        onTouchEnd={stopHold}
        onTouchCancel={stopHold}
        className="inline-flex w-11 shrink-0 select-none items-center justify-center border-l border-gray-200 text-lg font-semibold text-[#0F172A] transition-colors hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-40"
      >
        +
      </button>
    </div>
  );
}
