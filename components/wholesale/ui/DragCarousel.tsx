'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import WsIcon from '@/components/wholesale/WsIcon';

type Props = {
  icon: string;
  title: ReactNode;
  subtitle?: ReactNode;
  href?: string;
  moreLabel?: ReactNode;
  id?: string;
  /** CSS width of one slide, e.g. "260px" or "calc((100% - 3 * 14px) / 4)". */
  itemWidth?: string;
  className?: string;
  children: ReactNode;
};

/**
 * Horizontal carousel: native scroll + snap, mouse drag to scroll, arrow buttons.
 * A drag never fires the click on the card underneath.
 */
export default function DragCarousel({
  icon,
  title,
  subtitle,
  href,
  moreLabel,
  id,
  itemWidth = '240px',
  className = '',
  children,
}: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const drag = useRef({ active: false, startX: 0, startScroll: 0, moved: false });
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);
  const [dragging, setDragging] = useState(false);

  const updateEdges = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    updateEdges();
    const observer = new ResizeObserver(updateEdges);
    observer.observe(el);
    el.addEventListener('scroll', updateEdges, { passive: true });
    return () => {
      observer.disconnect();
      el.removeEventListener('scroll', updateEdges);
    };
  }, [updateEdges, children]);

  const scrollByPage = (direction: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * el.clientWidth * 0.85, behavior: 'smooth' });
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    const el = trackRef.current;
    if (!el) return;
    drag.current = { active: true, startX: event.clientX, startScroll: el.scrollLeft, moved: false };
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const el = trackRef.current;
    const state = drag.current;
    if (!el || !state.active) return;
    const dx = event.clientX - state.startX;
    if (!state.moved && Math.abs(dx) > 5) {
      state.moved = true;
      setDragging(true);
      el.setPointerCapture(event.pointerId);
    }
    if (state.moved) el.scrollLeft = state.startScroll - dx;
  };

  const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const el = trackRef.current;
    if (!drag.current.active) return;
    drag.current.active = false;
    if (el?.hasPointerCapture(event.pointerId)) el.releasePointerCapture(event.pointerId);
    // Let the click (if any) see `moved` before resetting it.
    requestAnimationFrame(() => setDragging(false));
  };

  const onClickCapture = (event: React.MouseEvent) => {
    if (drag.current.moved) {
      event.preventDefault();
      event.stopPropagation();
      drag.current.moved = false;
    }
  };

  return (
    <section className={`ws-carousel ${className}`} id={id}>
      <div className="ws-carousel-hdr">
        <div className="ws-carousel-title">
          <span className="ws-carousel-ico">
            <WsIcon name={icon} />
          </span>
          <div>
            {href ? (
              <Link href={href}>
                <h2>{title}</h2>
              </Link>
            ) : (
              <h2>{title}</h2>
            )}
            {subtitle ? <p>{subtitle}</p> : null}
          </div>
        </div>
        <div className="ws-carousel-actions">
          {href && moreLabel ? (
            <Link href={href} className="ws-carousel-more">
              {moreLabel}
              <WsIcon name="arrow" />
            </Link>
          ) : null}
          <button type="button" aria-label="Previous" disabled={!canPrev} onClick={() => scrollByPage(-1)}>
            <WsIcon name="arrow" className="rotate-180" />
          </button>
          <button type="button" aria-label="Next" disabled={!canNext} onClick={() => scrollByPage(1)}>
            <WsIcon name="arrow" />
          </button>
        </div>
      </div>
      <div
        ref={trackRef}
        className={`ws-carousel-track${dragging ? ' is-dragging' : ''}`}
        style={{ ['--ws-slide' as string]: itemWidth }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerLeave={endDrag}
        onClickCapture={onClickCapture}
        onDragStart={(event) => event.preventDefault()}
      >
        {children}
      </div>
    </section>
  );
}
