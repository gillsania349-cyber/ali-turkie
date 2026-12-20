/* eslint-disable @next/next/no-img-element */
'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { tokenStorage } from '@/lib/auth';
import { useAuth } from '@/contexts/AuthContext';
import { formatTry } from '@/lib/retail/occasions';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

type OrderItem = {
  id: string;
  productName: string;
  productSlug: string | null;
  productImage: string | null;
  quantity: number;
  unitPrice: number;
  itemTotal: number;
  selectedVariations: Record<string, unknown> | null;
};
type Order = {
  id: string;
  orderNumber: string;
  status: string;
  totalAmount: number;
  createdAt: string;
  shippedAt: string | null;
  deliveredAt: string | null;
  items: OrderItem[];
};

/* The seller moves the order along: placed → accepted/preparing → shipped → delivered. */
const STEPS = ['Order placed', 'Preparing', 'Shipped', 'Delivered'];
const STAGE: Record<string, number> = { pending: 0, accepted: 1, preparing: 1, shipped: 2, delivered: 3 };
const CLOSED: Record<string, string> = {
  cancelled: 'This order was cancelled. Any payment is refunded to your card within 3 business days.',
  rejected: 'The seller couldn’t fulfil this order. Any payment is refunded to your card within 3 business days.',
  returned: 'This order was returned.',
};

const fmtDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

function variantLabel(v: Record<string, unknown> | null) {
  if (!v || typeof v !== 'object') return '';
  return Object.entries(v)
    .filter(([k, val]) => val && typeof val !== 'object' && !/id$/i.test(k))
    .map(([, val]) => String(val))
    .join(' · ');
}

/** The signed-in shopper's real retail orders, newest first. */
export default function RetailOrdersPage() {
  const { isAuthenticated, isLoading } = useAuth();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAuthenticated) return;
    const token = tokenStorage.getAccessToken();
    fetch(`${API_URL}/retail/orders?page=1&limit=50`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d) => setOrders(Array.isArray(d?.orders) ? d.orders : []))
      .catch(() => {
        setError('We couldn’t load your orders. Please try again.');
        setOrders([]);
      });
  }, [isAuthenticated]);

  const header = (
    <div className="gp-pg-hdr">
      <div className="crumbs">
        <Link href="/retail">Home</Link> / My orders
      </div>
      <h1>My orders</h1>
      <p>{orders?.length ? `${orders.length} ${orders.length === 1 ? 'order' : 'orders'}` : ''}</p>
    </div>
  );

  if (!isLoading && !isAuthenticated) {
    return (
      <main id="main" className="gp-page gp-orders-page">
        {header}
        <section className="gp-sec">
          <div className="fav-empty">
            <h2>Sign in to see your orders</h2>
            <p>Your orders, tracking and returns are on your account.</p>
            <Link className="gp-btn-dark" href="/auth/login?redirect=/retail/orders">
              Sign in
            </Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main id="main" className="gp-page gp-orders-page">
      {header}
      <section className="gp-sec">
        {error && <p className="order-cancel">{error}</p>}
        {orders === null ? (
          <p>Loading your orders…</p>
        ) : orders.length === 0 ? (
          <div className="fav-empty">
            <h2>No orders yet</h2>
            <p>When you buy something, you can follow it here.</p>
            <Link className="gp-btn-dark" href="/retail/products">
              Start shopping
            </Link>
          </div>
        ) : (
          orders.map((o) => {
            const closed = CLOSED[o.status];
            const st = STAGE[o.status] ?? 0;
            return (
              <div className="order-card" key={o.id}>
                <div className="order-top">
                  <div>
                    <b>Order #{o.orderNumber}</b>
                    <br />
                    <span>
                      {fmtDate(o.createdAt)} · {formatTry(o.totalAmount)}
                    </span>
                  </div>
                  <span className={`order-status${closed ? ' off' : ''}`}>{closed ? o.status.replace(/^./, (c) => c.toUpperCase()) : STEPS[st]}</span>
                </div>

                {closed ? (
                  <div className="order-cancel">{closed}</div>
                ) : (
                  <ol className="track">
                    {STEPS.map((s, k) => (
                      <li key={s} className={k < st ? 'done' : k === st ? 'now' : undefined}>
                        <i />
                        <span>{s}</span>
                        {k === 0 ? <em>{fmtDate(o.createdAt)}</em> : k === 2 && o.shippedAt ? <em>{fmtDate(o.shippedAt)}</em> : k === 3 && o.deliveredAt ? <em>{fmtDate(o.deliveredAt)}</em> : null}
                      </li>
                    ))}
                  </ol>
                )}

                <div className="order-items">
                  {o.items.map((i) => {
                    const meta = [variantLabel(i.selectedVariations), `Qty ${i.quantity}`].filter(Boolean).join(' · ');
                    const href = i.productSlug ? `/retail/products/${i.productSlug}` : `/retail/products?search=${encodeURIComponent(i.productName)}`;
                    return (
                      <div className="order-item" key={i.id}>
                        <Link href={href}>{i.productImage ? <img src={i.productImage} alt="" /> : <span className="order-noimg" />}</Link>
                        <div className="oi-info">
                          <Link href={href}>
                            <b>{i.productName}</b>
                          </Link>
                          <span>{meta}</span>
                        </div>
                        <b className="oi-price">{formatTry(i.itemTotal || i.unitPrice * i.quantity)}</b>
                      </div>
                    );
                  })}
                </div>

                <div className="order-actions">
                  <Link className="gp-btn-light" href={`/retail/orders/${o.id}`}>
                    Order details
                  </Link>
                  {o.status === 'delivered' && o.items[0]?.productSlug && (
                    <Link className="gp-btn-light" href={`/retail/products/${o.items[0].productSlug}#reviews`}>
                      Write a review
                    </Link>
                  )}
                </div>
              </div>
            );
          })
        )}
      </section>
    </main>
  );
}
