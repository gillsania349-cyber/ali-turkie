'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

export type ThemedSelectOption = { value: string; label: ReactNode; disabled?: boolean };

type ThemedSelectProps = {
  options: ThemedSelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: ReactNode;
  /** Accessible name when there is no visible <label>. */
  ariaLabel?: string;
  id?: string;
  /** Classes for the wrapper (width, margins…). */
  className?: string;
  /** Replace the default trigger look, e.g. to sit inside a pill or search bar. */
  triggerClassName?: string;
  /** Text shown before the selected label inside the trigger. */
  prefix?: ReactNode;
  align?: 'left' | 'right';
  disabled?: boolean;
};

/**
 * Site-themed replacement for the native <select>, whose option list can't be
 * styled. Colours come from CSS variables, so it picks up the theme of the
 * section it is rendered in.
 */
export default function ThemedSelect({
  options,
  value,
  onChange,
  placeholder,
  ariaLabel,
  id,
  className = '',
  triggerClassName,
  prefix,
  align = 'left',
  disabled = false,
}: ThemedSelectProps) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const autoId = useId();
  const listId = `${id || autoId}-list`;

  const selectedIndex = options.findIndex((o) => o.value === value);
  const selected = selectedIndex >= 0 ? options[selectedIndex] : undefined;

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  // Keep the highlighted option in view while navigating with the keyboard.
  useEffect(() => {
    if (!open || active < 0) return;
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  const openList = () => {
    if (disabled) return;
    setActive(selectedIndex >= 0 ? selectedIndex : 0);
    setOpen(true);
  };

  const choose = (index: number) => {
    const option = options[index];
    if (!option || option.disabled) return;
    onChange(option.value);
    setOpen(false);
  };

  const step = (from: number, delta: number) => {
    let i = from;
    for (let n = 0; n < options.length; n += 1) {
      i = (i + delta + options.length) % options.length;
      if (!options[i].disabled) return i;
    }
    return from;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        if (!open) openList();
        else setActive((a) => step(a, 1));
        break;
      case 'ArrowUp':
        event.preventDefault();
        if (!open) openList();
        else setActive((a) => step(a, -1));
        break;
      case 'Home':
        if (open) {
          event.preventDefault();
          setActive(step(-1, 1));
        }
        break;
      case 'End':
        if (open) {
          event.preventDefault();
          setActive(step(options.length, -1));
        }
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        if (open) choose(active);
        else openList();
        break;
      case 'Escape':
        if (open) {
          event.preventDefault();
          setOpen(false);
        }
        break;
      case 'Tab':
        setOpen(false);
        break;
      default:
        // Type-ahead: jump to the next option starting with the typed letter.
        if (open && event.key.length === 1) {
          const letter = event.key.toLowerCase();
          const start = active;
          for (let n = 1; n <= options.length; n += 1) {
            const i = (start + n) % options.length;
            const label = options[i].label;
            if (typeof label === 'string' && label.toLowerCase().startsWith(letter)) {
              setActive(i);
              break;
            }
          }
        }
    }
  };

  return (
    <div ref={rootRef} className={`gp-select${open ? ' is-open' : ''} ${className}`}>
      <button
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={ariaLabel}
        aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
        disabled={disabled}
        className={triggerClassName ?? 'gp-select-trigger'}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKeyDown}
      >
        {prefix ? <span className="gp-select-prefix">{prefix}</span> : null}
        <span className={`gp-select-value${selected ? '' : ' is-placeholder'}`}>{selected ? selected.label : placeholder}</span>
        <svg className="gp-select-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open ? (
        <ul ref={listRef} id={listId} role="listbox" className={`gp-select-list gp-select-list--${align}`} tabIndex={-1}>
          {options.map((option, index) => {
            const isSelected = option.value === value;
            return (
              <li
                key={option.value || `opt-${index}`}
                id={`${listId}-${index}`}
                data-index={index}
                role="option"
                aria-selected={isSelected}
                aria-disabled={option.disabled || undefined}
                className={`gp-select-option${isSelected ? ' is-selected' : ''}${index === active ? ' is-active' : ''}${option.disabled ? ' is-disabled' : ''}`}
                onMouseEnter={() => setActive(index)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(index)}
              >
                <span>{option.label}</span>
                {isSelected ? (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m5 12.5 4.5 4.5L19 7.5" />
                  </svg>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
