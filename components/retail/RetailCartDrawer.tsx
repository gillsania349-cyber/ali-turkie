'use client';

import ThemedSelect from '@/components/ui/ThemedSelect';
import { FormEvent, ReactNode, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch } from '@/store/store';
import {
  selectRetailCartItems,
  selectGuestRetailCartItems,
  selectRetailCartIsInitialized,
  fetchRetailCart,
  initializeRetailCart,
  updateRetailCartItem,
  removeFromRetailCart,
  updateGuestRetailCartItem,
  removeFromGuestRetailCart,
  clearGuestRetailCart,
} from '@/store/slices/retailCartSlice';
import { useRouter } from 'next/navigation';
import { tokenStorage } from '@/lib/auth';
import { useAuth } from '@/contexts/AuthContext';
import { paymentsApi, ApiError } from '@/lib/api';
import { TR_PROVINCES, TR_PROVINCES_SORTED, districtsOf } from '@/lib/retail/tr-locations';
import CheckoutFormFrame from '@/components/payments/CheckoutFormFrame';

const VAT_RATE = 0.1;
const INSTALMENTS = 3;
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
/** PayTR placeholder for buyers who don't give a TC kimlik (not validated for B2C). */
const DEFAULT_IDENTITY_NUMBER = '11111111111';

type View = 'cart' | 'address' | 'payment';

const formatPrice = (price: number, decimals = 0) =>
  `₺${(Number.isFinite(price) ? price : 0).toLocaleString('tr-TR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;

/** "05321234567" → "0532 123 45 67" */
const formatPhone = (value: string) => {
  const d = value.replace(/\D/g, '').slice(0, 11);
  return [d.slice(0, 4), d.slice(4, 7), d.slice(7, 9), d.slice(9, 11)].filter(Boolean).join(' ');
};

interface DrawerLine {
  key: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- guest and server cart items have different shapes
  raw: any;
  name: string;
  slug?: string;
  brand?: string;
  image?: string | null;
  meta: string;
  unitPrice: number;
  quantity: number;
  maxQuantity: number | null;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toLine(item: any, index: number, isGuest: boolean): DrawerLine {
  const selections: Record<string, string> = item.variationSelections || {};
  return {
    key: isGuest ? `guest-${item.addedAt || index}` : item.id,
    raw: item,
    name: (isGuest ? item.productName : item.product?.name) || 'Product',
    slug: isGuest ? item.productSlug : item.product?.slug,
    brand: isGuest ? item.brandName : item.product?.brand?.name,
    image: isGuest ? item.productImage : item.product?.image,
    meta: Object.values(selections).filter(Boolean).join(' · '),
    unitPrice: Number(item.unit_price || item.unitPrice || item.currentUnitPrice || 0),
    quantity: item.quantity,
    maxQuantity: isGuest ? null : item.availableStock ?? null,
  };
}

interface Address {
  name: string;
  email: string;
  phone: string;
  province: string;
  district: string;
  postcode: string;
  address: string;
}

type AddressErrors = Partial<Record<keyof Address, string>>;

const EMPTY_ADDRESS: Address = { name: '', email: '', phone: '', province: '', district: '', postcode: '', address: '' };

function validateAddress(a: Address): AddressErrors {
  const e: AddressErrors = {};
  if (a.name.trim().split(/\s+/).filter(Boolean).length < 2) e.name = 'Enter your first and last name';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a.email.trim())) e.email = 'Enter a valid email address';
  if (!/^05\d{9}$/.test(a.phone.replace(/\D/g, ''))) e.phone = 'Enter a mobile number like 05XX XXX XX XX';
  if (!a.province) e.province = 'Choose a province';
  if (!a.district) e.district = 'Choose a district';
  const plate = TR_PROVINCES.find((p) => p.name === a.province)?.code;
  if (!/^\d{5}$/.test(a.postcode)) e.postcode = 'Postcode must be 5 digits';
  else if (plate && !a.postcode.startsWith(plate)) e.postcode = `${a.province} postcodes start with ${plate}`;
  if (a.address.trim().length < 10) e.address = 'Enter neighbourhood, street and building no';
  return e;
}

function Field({ label, error, className, children }: { label: string; error?: string; className?: string; children: ReactNode }) {
  return (
    <label className={`gp-co-f ${error ? 'err' : ''} ${className || ''}`}>
      <span className="l">{label}</span>
      {children}
      {error && <span className="e">{error}</span>}
    </label>
  );
}

interface RetailCartDrawerProps {
  open: boolean;
  onClose: () => void;
}

export default function RetailCartDrawer({ open, onClose }: RetailCartDrawerProps) {
  const dispatch = useDispatch<AppDispatch>();
  const { user, isAuthenticated } = useAuth();
  const cartItems = useSelector(selectRetailCartItems);
  const guestItems = useSelector(selectGuestRetailCartItems);
  const isInitialized = useSelector(selectRetailCartIsInitialized);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const [view, setView] = useState<View>('cart');
  const [addr, setAddr] = useState<Address>(EMPTY_ADDRESS);
  const [addrErrors, setAddrErrors] = useState<AddressErrors>({});
  const [identityNumber, setIdentityNumber] = useState('');
  const [consents, setConsents] = useState({ distanceSales: false, commissionAndPayment: false, kvkk: false });
  const [consentError, setConsentError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [paymentPageUrl, setPaymentPageUrl] = useState<string | null>(null);
  const [livePayment, setLivePayment] = useState<{ transactionId: string; orderId: string; orderNumber?: string } | null>(null);
  const router = useRouter();

  /** Order paid: empty the cart and show the success page. */
  const finishPaid = (orderId: string, orderNumber?: string) => {
    if (isGuest) dispatch(clearGuestRetailCart());
    else dispatch(fetchRetailCart());
    setPaymentPageUrl(null);
    setLivePayment(null);
    onClose();
    router.push(`/retail/checkout/success?orderNumber=${encodeURIComponent(orderNumber || '')}&orderId=${encodeURIComponent(orderId)}`);
  };

  const isGuest = typeof window !== 'undefined' ? !tokenStorage.getAccessToken() : true;
  const lines = (isGuest ? guestItems : cartItems).map((item, i) => toLine(item, i, isGuest));
  const pieceCount = lines.reduce((sum, l) => sum + l.quantity, 0);
  const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
  const vat = subtotal - subtotal / (1 + VAT_RATE);

  // Load the cart the first time the drawer opens
  useEffect(() => {
    if (!open) return;
    if (!isInitialized) dispatch(initializeRetailCart());
    else if (!isGuest) dispatch(fetchRetailCart());
  }, [open, isInitialized, isGuest, dispatch]);

  // Reopening shows the cart again, unless a payment is in progress
  const paymentInProgress = useRef(false);
  paymentInProgress.current = Boolean(paymentPageUrl);
  useEffect(() => {
    if (open && !paymentInProgress.current) setView('cart');
  }, [open]);

  // Prefill contact details for signed-in users
  useEffect(() => {
    if (!isAuthenticated || !user) return;
    const name = (user as { name?: string }).name;
    setAddr((a) => ({ ...a, name: a.name || name || '', email: a.email || user.email || '' }));
  }, [isAuthenticated, user]);

  // Escape closes; lock page scroll while open
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  const setQuantity = async (line: DrawerLine, quantity: number) => {
    if (quantity < 1) return;
    setBusyKey(line.key);
    try {
      if (isGuest) {
        dispatch(updateGuestRetailCartItem({
          productId: line.raw.productId,
          combinationKey: line.raw.combinationKey,
          addedAt: line.raw.addedAt,
          quantity,
        }));
      } else {
        await dispatch(updateRetailCartItem({ cartItemId: line.raw.id, quantity })).unwrap();
      }
    } catch (error) {
      console.error('Failed to update quantity:', error);
    } finally {
      setBusyKey(null);
    }
  };

  const remove = async (line: DrawerLine) => {
    setBusyKey(line.key);
    try {
      if (isGuest) {
        dispatch(removeFromGuestRetailCart({
          productId: line.raw.productId,
          combinationKey: line.raw.combinationKey,
          addedAt: line.raw.addedAt,
        }));
      } else {
        await dispatch(removeFromRetailCart(line.raw.id)).unwrap();
      }
    } catch (error) {
      console.error('Failed to remove item:', error);
    } finally {
      setBusyKey(null);
    }
  };

  const updateAddr = (patch: Partial<Address>) => {
    setAddr((a) => ({ ...a, ...patch }));
    setAddrErrors((e) => {
      const next = { ...e };
      (Object.keys(patch) as (keyof Address)[]).forEach((k) => delete next[k]);
      return next;
    });
  };

  const submitAddress = (e: FormEvent) => {
    e.preventDefault();
    const errors = validateAddress(addr);
    setAddrErrors(errors);
    if (Object.keys(errors).length === 0) setView('payment');
  };

  const startPayment = async () => {
    if (!consents.distanceSales || !consents.commissionAndPayment || !consents.kvkk) {
      setConsentError(true);
      return;
    }
    if (identityNumber && !/^\d{11}$/.test(identityNumber)) {
      setSubmitError('TC identity number must be 11 digits');
      return;
    }
    if (lines.length === 0) return;

    setSubmitting(true);
    setSubmitError(null);
    try {
      const token = tokenStorage.getAccessToken();
      const name = addr.name.trim();
      const email = addr.email.toLowerCase().trim();
      const phone = addr.phone.replace(/\D/g, '');
      const street = addr.address.trim();

      // 1. Create the order (payment_status = 'pending')
      const orderResp = await fetch(`${API_URL}/retail/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
        body: JSON.stringify({
          customerEmail: email,
          customerName: name,
          customerPhone: phone,
          shippingAddress: {
            addressLine1: street,
            city: addr.province,
            state: addr.district,
            postalCode: addr.postcode,
            country: 'Turkey',
          },
          billingSameAsShipping: true,
          items: lines.map((l) => ({
            productId: l.raw.productId,
            quantity: l.quantity,
            combinationKey: l.raw.combinationKey,
            unitPrice: l.unitPrice,
            productName: l.name,
            productSlug: l.slug,
            productImage: l.image || undefined,
            brandName: l.brand,
            variationSelections: l.raw.variationSelections,
          })),
          subtotal,
          shippingCost: 0,
          totalAmount: subtotal,
          paymentMethod: 'paytr',
        }),
      });
      if (!orderResp.ok) {
        const error = await orderResp.json().catch(() => ({}));
        throw new Error(error.message || 'Could not create your order.');
      }
      const order = await orderResp.json();

      // 2. Open a PayTR hosted payment page for it
      const [firstName, ...rest] = name.split(/\s+/);
      const contact = {
        contactName: name,
        address: `${street}, ${addr.district}`,
        city: addr.province,
        country: 'Turkey',
        zipCode: addr.postcode,
      };
      const checkout = await paymentsApi.createCheckout(
        {
          orderScope: 'retail',
          orderId: order.id,
          amount: order.total_amount ?? subtotal,
          currency: 'TRY',
          buyer: {
            name: firstName,
            surname: rest.join(' ') || firstName,
            email,
            gsmNumber: phone,
            identityNumber: identityNumber || DEFAULT_IDENTITY_NUMBER,
          },
          shippingAddress: contact,
          billingAddress: contact,
          acceptDistanceSalesContract: consents.distanceSales,
          acceptCommissionAndPayment: consents.commissionAndPayment,
          acceptKvkk: consents.kvkk,
        },
        token || undefined,
      );
      const orderNumber = order.orderNumber || order.order_number;
      if (checkout.demo || !checkout.paymentPageUrl) {
        // No PayTR keys on the API: demo payment marks the order paid.
        const res = await fetch(`${API_URL}/payments/demo/confirm`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ scope: 'retail', orderId: order.id }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.message || 'Payment could not be completed.');
        finishPaid(order.id, data.orderNumber || orderNumber);
        return;
      }
      setLivePayment({ transactionId: checkout.transactionId, orderId: order.id, orderNumber });
      setPaymentPageUrl(checkout.paymentPageUrl);
    } catch (error: unknown) {
      console.error('Checkout failed', error);
      setSubmitError(
        error instanceof ApiError || error instanceof Error
          ? error.message
          : 'Could not start the payment. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const leavePayment = () => {
    setPaymentPageUrl(null);
    setView('address');
  };

  const districts = districtsOf(addr.province);

  return (
    <>
      <div className={`gp-cdr-ov ${open ? 'open' : ''}`} onClick={onClose} aria-hidden="true" />
      <aside
        className={`gp-cdr ${open ? 'open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={view === 'cart' ? 'Shopping cart' : 'Checkout'}
        aria-hidden={!open}
        inert={!open}
      >
        <div className="gp-cdr-hd">
          <h2>{view === 'cart' ? `My Cart (${pieceCount})` : 'Checkout'}</h2>
          <button type="button" className="gp-cdr-x" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        {view === 'cart' && (
          <>
            <div className="gp-cdr-body">
              {lines.length === 0 ? (
                <div className="gp-cdr-empty">
                  <p className="t">Your cart is empty</p>
                  <p>Add some products to get started.</p>
                  <Link href="/retail/products" className="gp-cdr-btn" onClick={onClose}>
                    Explore products
                  </Link>
                </div>
              ) : (
                lines.map((line) => {
                  const busy = busyKey === line.key;
                  const href = line.slug ? `/retail/products/${line.slug}` : '#';
                  return (
                    <div key={line.key} className={`gp-cdr-it ${busy ? 'busy' : ''}`}>
                      <Link href={href} className="gp-cdr-img" onClick={onClose}>
                        {line.image ? <Image src={line.image} alt={line.name} fill sizes="64px" /> : null}
                      </Link>
                      <div className="gp-cdr-info">
                        {line.brand && <p className="b">{line.brand}</p>}
                        <Link href={href} className="n" onClick={onClose}>
                          {line.name}
                        </Link>
                        {line.meta && <p className="m">{line.meta}</p>}
                        <div className="gp-cdr-qty">
                          <button
                            type="button"
                            aria-label="Decrease quantity"
                            disabled={busy || line.quantity <= 1}
                            onClick={() => setQuantity(line, line.quantity - 1)}
                          >
                            −
                          </button>
                          <span>{line.quantity}</span>
                          <button
                            type="button"
                            aria-label="Increase quantity"
                            disabled={busy || (line.maxQuantity !== null && line.quantity >= line.maxQuantity)}
                            onClick={() => setQuantity(line, line.quantity + 1)}
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <div className="gp-cdr-side">
                        <p className="p">{formatPrice(line.unitPrice * line.quantity)}</p>
                        <button type="button" className="rm" disabled={busy} onClick={() => remove(line)}>
                          Remove
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {lines.length > 0 && (
              <div className="gp-cdr-ft">
                <div className="row">
                  <span>Subtotal</span>
                  <span>{formatPrice(subtotal)}</span>
                </div>
                <div className="row">
                  <span>Shipping</span>
                  <span className="free">Free</span>
                </div>
                <div className="row tot">
                  <span>Total</span>
                  <span>{formatPrice(subtotal)}</span>
                </div>
                <p className="note">
                  or {INSTALMENTS} × {formatPrice(subtotal / INSTALMENTS)} interest-free
                </p>
                <p className="note">Prices include VAT ({formatPrice(vat, 2)} KDV)</p>
                <button type="button" className="gp-cdr-btn" onClick={() => setView('address')}>
                  Checkout →
                </button>
              </div>
            )}
          </>
        )}

        {view === 'address' && (
          <form className="gp-co" onSubmit={submitAddress} noValidate>
            <div className="gp-cdr-body">
              <p className="gp-co-step">Step 1 of 3 — Delivery address</p>
              <div className="gp-co-grid">
                <Field label="Full name" error={addrErrors.name} className="full">
                  <input
                    autoComplete="name"
                    placeholder="Name Surname"
                    value={addr.name}
                    onChange={(e) => updateAddr({ name: e.target.value })}
                  />
                </Field>
                <Field label="Email" error={addrErrors.email}>
                  <input
                    type="email"
                    autoComplete="email"
                    placeholder="name@example.com"
                    value={addr.email}
                    onChange={(e) => updateAddr({ email: e.target.value })}
                  />
                </Field>
                <Field label="Mobile phone" error={addrErrors.phone}>
                  <input
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    placeholder="05XX XXX XX XX"
                    value={addr.phone}
                    onChange={(e) => updateAddr({ phone: formatPhone(e.target.value) })}
                  />
                </Field>
                <p className="gp-co-hint full">We send your order confirmation and tracking link to this email.</p>
                <Field label="Province" error={addrErrors.province}>
                  <ThemedSelect
                    ariaLabel="Province"
                    placeholder="Choose"
                    value={addr.province}
                    onChange={(v) => updateAddr({ province: v, district: '' })}
                    options={TR_PROVINCES_SORTED.map((p) => ({ value: p.name, label: p.name }))}
                  />
                </Field>
                <Field label="District" error={addrErrors.district}>
                  <ThemedSelect
                    ariaLabel="District"
                    placeholder={addr.province ? 'Choose' : 'Choose a province first'}
                    disabled={!addr.province}
                    value={addr.district}
                    onChange={(v) => updateAddr({ district: v })}
                    options={districts.map((d) => ({ value: d, label: d }))}
                  />
                </Field>
                <Field label="Postcode" error={addrErrors.postcode}>
                  <input
                    inputMode="numeric"
                    autoComplete="postal-code"
                    maxLength={5}
                    placeholder="5 digits"
                    value={addr.postcode}
                    onChange={(e) => updateAddr({ postcode: e.target.value.replace(/\D/g, '').slice(0, 5) })}
                  />
                </Field>
                <Field label="Address" error={addrErrors.address} className="full">
                  <input
                    autoComplete="street-address"
                    placeholder="Neighbourhood, street, building no, flat"
                    value={addr.address}
                    onChange={(e) => updateAddr({ address: e.target.value })}
                  />
                </Field>
              </div>
            </div>
            <div className="gp-cdr-ft">
              <button type="button" className="gp-cdr-btn ghost" onClick={() => setView('cart')}>
                ← Back to cart
              </button>
              <button type="submit" className="gp-cdr-btn">
                Continue to payment →
              </button>
            </div>
          </form>
        )}

        {view === 'payment' && (
          <div className="gp-co">
            <div className="gp-cdr-body">
              <p className="gp-co-step">Step 2 of 3 — Payment</p>

              {paymentPageUrl ? (
                <>
                  <p className="gp-co-hint">
                    Your payment is processed securely by PayTR. Card details never reach Gedikpascha.
                  </p>
                  <div className="gp-co-pay">
                    <CheckoutFormFrame
                      paymentPageUrl={paymentPageUrl}
                      transactionId={livePayment?.transactionId}
                      onResult={(result) => {
                        if (result === 'paid' && livePayment) finishPaid(livePayment.orderId, livePayment.orderNumber);
                      }}
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="gp-co-card">
                    <div className="hd">
                      <span>Deliver to</span>
                      <button type="button" onClick={() => setView('address')}>
                        Edit
                      </button>
                    </div>
                    <p className="strong">{addr.name}</p>
                    <p>{addr.address}</p>
                    <p>
                      {addr.postcode} {addr.district} / {addr.province}
                    </p>
                    <p>
                      {addr.phone} · {addr.email}
                    </p>
                  </div>

                  <div className="gp-co-card">
                    <div className="hd">
                      <span>Order ({pieceCount} {pieceCount === 1 ? 'item' : 'items'})</span>
                    </div>
                    {lines.map((l) => (
                      <div key={l.key} className="gp-co-line">
                        <span>
                          {l.quantity} × {l.name}
                          {l.meta && <em> · {l.meta}</em>}
                        </span>
                        <span>{formatPrice(l.unitPrice * l.quantity)}</span>
                      </div>
                    ))}
                    <div className="gp-co-line">
                      <span>Shipping</span>
                      <span className="free">Free</span>
                    </div>
                    <div className="gp-co-line tot">
                      <span>Total</span>
                      <span>{formatPrice(subtotal)}</span>
                    </div>
                  </div>

                  <Field label="TC identity number (optional)">
                    <input
                      inputMode="numeric"
                      maxLength={11}
                      placeholder="11 digits — used for your invoice"
                      value={identityNumber}
                      onChange={(e) => setIdentityNumber(e.target.value.replace(/\D/g, '').slice(0, 11))}
                    />
                  </Field>

                  <div className={`gp-co-consents ${consentError ? 'err' : ''}`}>
                    {(
                      [
                        ['distanceSales', '/legal/distance-sales-contract', 'Distance Sales Contract'],
                        ['commissionAndPayment', '/legal/commission-and-payment', 'Commission & Payment Policy'],
                        ['kvkk', '/legal/kvkk', 'KVKK Privacy Notice'],
                      ] as const
                    ).map(([key, href, label]) => (
                      <label key={key}>
                        <input
                          type="checkbox"
                          checked={consents[key]}
                          onChange={(e) => {
                            setConsents((c) => ({ ...c, [key]: e.target.checked }));
                            setConsentError(false);
                          }}
                        />
                        <span>
                          I have read and accept the{' '}
                          <Link href={href} target="_blank">
                            {label}
                          </Link>
                          .
                        </span>
                      </label>
                    ))}
                    {consentError && <p className="e">Please accept all three to continue.</p>}
                  </div>

                  {submitError && <p className="gp-co-alert">{submitError}</p>}
                </>
              )}
            </div>
            <div className="gp-cdr-ft">
              {paymentPageUrl ? (
                <button type="button" className="gp-cdr-btn ghost" onClick={leavePayment}>
                  ← Edit details
                </button>
              ) : (
                <>
                  <button type="button" className="gp-cdr-btn ghost" onClick={() => setView('address')}>
                    ← Back to address
                  </button>
                  <button type="button" className="gp-cdr-btn" disabled={submitting} onClick={startPayment}>
                    {submitting ? 'Preparing payment…' : `Pay ${formatPrice(subtotal)} securely →`}
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
