'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSelector, useDispatch } from 'react-redux';
import Link from 'next/link';
import Image from 'next/image';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import LegalConsentBlock from '@/components/payments/LegalConsentBlock';
import CheckoutFormFrame from '@/components/payments/CheckoutFormFrame';
import DemoPaymentPanel from '@/components/payments/DemoPaymentPanel';
import { paymentsApi } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';

// PayTR requires a buyer identity number; B2B buyers provide their tax number,
// otherwise fall back to a sandbox-safe placeholder for development.
const DEFAULT_IDENTITY_NUMBER = '11111111111';
import { AppDispatch } from '@/store/store';
import {
  selectCartItems,
  selectGuestCartItems,
  selectCartSummary,
  selectCartIsInitialized,
  fetchCart,
  clearCart,
  CartItem,
  GuestCartItem,
} from '@/store/slices/cartSlice';
import { ordersApi, CreateOrderData, OrderItem, accountApi, redeemCodesApi, type CheckoutDetails } from '@/lib/api';
import { BUY_NOW_QUERY, buyNowSubtotal, readBuyNowItem } from '@/lib/wholesale/buy-now';
import { tokenStorage } from '@/lib/auth';
import { useUi } from '@/components/i18n/UiText';

// Form validation types
interface FormErrors {
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  addressLine1?: string;
  city?: string;
  postalCode?: string;
  cardName?: string;
  cardNumber?: string;
  cardExpiry?: string;
  cardCvc?: string;
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

function formatCardNumber(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 19);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ').trim();
}

function formatCardExpiry(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export default function CheckoutPage() {
  const ui = useUi();
  const router = useRouter();
  const dispatch = useDispatch<AppDispatch>();
  const { user, isAuthenticated } = useAuth();

  const cartItems = useSelector(selectCartItems);
  const guestItems = useSelector(selectGuestCartItems);
  const summary = useSelector(selectCartSummary);
  const isInitialized = useSelector(selectCartIsInitialized);

  const isGuest = typeof window !== 'undefined' ? !tokenStorage.getAccessToken() : true;

  // "Buy now" checks out one product on its own; the cart is left untouched.
  const [buyNowItem, setBuyNowItem] = useState<GuestCartItem | null>(null);
  const [modeReady, setModeReady] = useState(false);
  useEffect(() => {
    if (window.location.search.includes(BUY_NOW_QUERY)) setBuyNowItem(readBuyNowItem());
    setModeReady(true);
  }, []);

  const items: Array<CartItem | GuestCartItem> = buyNowItem ? [buyNowItem] : isGuest ? guestItems : cartItems;
  const subtotal = buyNowItem ? buyNowSubtotal(buyNowItem) : summary.subtotal;

  // Redeem code (% off eligible seller lines)
  const [redeemInput, setRedeemInput] = useState('');
  const [redeemCode, setRedeemCode] = useState('');
  const [discountAmount, setDiscountAmount] = useState(0);
  const [redeemMsg, setRedeemMsg] = useState<string | null>(null);
  const [redeemBusy, setRedeemBusy] = useState(false);
  const totalDue = Math.max(0, subtotal - discountAmount);

  // Saved contact + delivery details (signed-in buyers).
  const [savedDetails, setSavedDetails] = useState<CheckoutDetails | null>(null);
  const [saveDetails, setSaveDetails] = useState(true);

  // Form state
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('Turkey');
  const [notes, setNotes] = useState('');
  const [billingSameAsShipping, setBillingSameAsShipping] = useState(true);
  const [sellAsRetailer, setSellAsRetailer] = useState(false);

  // Card details (validated on this page; never stored — demo confirms locally, live PayTR re-collects securely)
  const [cardName, setCardName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');

  // UI state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  // PayTR hosted-checkout stage.
  const [stage, setStage] = useState<'form' | 'paying'>('form');
  const [checkoutFormContent, setCheckoutFormContent] = useState<string | null>(null);
  const [paymentPageUrl, setPaymentPageUrl] = useState<string | null>(null);
  const [demoOrder, setDemoOrder] = useState<{ id: string; number?: string; amount: number } | null>(null);
  // Live PayTR payment being waited on (transaction id + order number for the success page).
  const [livePayment, setLivePayment] = useState<{ transactionId: string; orderNumber?: string } | null>(null);
  // B2B legal consents (no distance-sales right for wholesale).
  const [acceptCommissionAndPayment, setAcceptCommissionAndPayment] = useState(false);
  const [acceptKvkk, setAcceptKvkk] = useState(false);
  const consentsOk = acceptCommissionAndPayment && acceptKvkk;
  const handleConsentChange = (
    key: 'distanceSales' | 'commissionAndPayment' | 'kvkk',
    value: boolean,
  ) => {
    if (key === 'commissionAndPayment') setAcceptCommissionAndPayment(value);
    if (key === 'kvkk') setAcceptKvkk(value);
  };

  // Fetch cart on mount
  useEffect(() => {
    if (!isInitialized) {
      dispatch(fetchCart());
    }
  }, [dispatch, isInitialized]);

  // Pre-fill form with user data if authenticated
  useEffect(() => {
    if (isAuthenticated && user) {
      if (user.name) setCustomerName((v) => v || user.name || '');
      if (user.email) setCustomerEmail((v) => v || user.email || '');
    }
  }, [isAuthenticated, user]);

  useEffect(() => {
    const token = tokenStorage.getAccessToken();
    if (!isAuthenticated || !token) return;
    let cancelled = false;
    accountApi
      .getCheckoutDetails(token)
      .then(({ details }) => {
        if (cancelled || !details) return;
        setSavedDetails(details);
        const fill = (setter: (fn: (v: string) => string) => void, value: string) => {
          if (value) setter((current) => current || value);
        };
        fill(setCustomerName, details.fullName);
        fill(setCustomerEmail, details.email);
        fill(setCustomerPhone, details.phone);
        fill(setAddressLine1, details.addressLine1);
        fill(setAddressLine2, details.addressLine2);
        fill(setCity, details.city);
        fill(setState, details.state);
        fill(setPostalCode, details.postalCode);
        if (details.country) setCountry(details.country);
      })
      .catch(() => {
        // No saved details yet, or the lookup failed — the form simply stays empty.
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  // Redirect to cart if empty
  useEffect(() => {
    if (modeReady && isInitialized && items.length === 0) {
      router.push('/wholesale/cart');
    }
  }, [modeReady, isInitialized, items.length, router]);

  // Format currency
  const formatPrice = (price: number) => {
    return `₺${price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  // Validate form — address + card required before place order
  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!customerName.trim()) {
      newErrors.customerName = 'Full name is required';
    }

    if (!customerEmail.trim()) {
      newErrors.customerEmail = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
      newErrors.customerEmail = 'Please enter a valid email';
    }

    if (!customerPhone.trim()) {
      newErrors.customerPhone = 'Phone number is required';
    }

    if (!addressLine1.trim()) {
      newErrors.addressLine1 = 'Address is required';
    }

    if (!city.trim()) {
      newErrors.city = 'City is required';
    }

    if (!postalCode.trim()) {
      newErrors.postalCode = 'Postal code is required';
    }

    if (!cardName.trim()) {
      newErrors.cardName = 'Name on card is required';
    }

    const cardDigits = cardNumber.replace(/\D/g, '');
    if (cardDigits.length < 15) {
      newErrors.cardNumber = 'Enter a valid card number';
    }

    if (!/^\d{2}\/\d{2}$/.test(cardExpiry.trim())) {
      newErrors.cardExpiry = 'Use MM/YY';
    }

    if (cardCvc.replace(/\D/g, '').length < 3) {
      newErrors.cardCvc = 'Enter CVC';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Type guard for cart item
  const isCartItem = (item: CartItem | GuestCartItem): item is CartItem => {
    return 'id' in item && 'product' in item;
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;
    if (items.length === 0) {
      setSubmitError('Your cart is empty');
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      // Transform cart items to order items
      const orderItems: OrderItem[] = items.map((item) => {
        if (isCartItem(item)) {
          return {
            productId: item.productId,
            packSizeId: item.packSizeId || undefined,
            quantity: item.quantity,
            selectedVariations: item.selectedVariations,
            unitPrice: item.currentUnitPrice,
            packPrice: item.currentPackPrice,
            productName: item.product?.name || 'Unknown Product',
            productSlug: item.product?.slug,
            productImage: item.product?.image || undefined,
            brandName: item.product?.brand?.name,
            packLabel: item.packSize?.label,
            packQuantity: item.packSize?.quantity,
          };
        } else {
          return {
            productId: item.productId,
            packSizeId: item.packSizeId,
            quantity: item.quantity,
            selectedVariations: item.selectedVariations,
            unitPrice: item.unitPrice || 0,
            packPrice: item.packPrice || 0,
            productName: item.productName || 'Unknown Product',
            productSlug: item.productSlug,
            productImage: item.productImage,
            brandName: item.brandName,
            packLabel: item.packLabel,
            packQuantity: item.packQuantity,
          };
        }
      });

      const orderData: CreateOrderData = {
        customerEmail: customerEmail.toLowerCase().trim(),
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim() || undefined,
        shippingAddress: {
          addressLine1: addressLine1.trim(),
          addressLine2: addressLine2.trim() || undefined,
          city: city.trim(),
          state: state.trim() || undefined,
          postalCode: postalCode.trim(),
          country: country.trim(),
        },
        billingSameAsShipping,
        items: orderItems,
        subtotal,
        shippingCost: 0, // Free shipping
        totalAmount: totalDue,
        redeemCode: redeemCode || undefined,
        saveDetails: isAuthenticated && saveDetails,
        buyNow: Boolean(buyNowItem),
        notes: notes.trim() || undefined,
        paymentMethod: 'paytr',
        sellAsRetailer: sellAsRetailer,
      };

      const token = tokenStorage.getAccessToken();
      // 1. Create the order (payment_status='pending').
      const order = (await ordersApi.createOrder(orderData, token || undefined)) as {
        id: string;
        orderNumber?: string;
        order_number?: string;
        totalAmount?: number;
      };
      const orderNumber = order.orderNumber || order.order_number;

      // 2. Open an PayTR Hosted Checkout Form for this order (B2B → no COD).
      const [firstName, ...rest] = customerName.trim().split(/\s+/);
      const surname = rest.length > 0 ? rest.join(' ') : firstName;
      const fullAddress = [addressLine1.trim(), addressLine2.trim()].filter(Boolean).join(', ');

      const checkout = await paymentsApi.createCheckout(
        {
          orderScope: 'wholesale',
          orderId: order.id,
          amount: order.totalAmount ?? totalDue,
          currency: 'TRY',
          buyer: {
            name: firstName || customerName,
            surname,
            email: customerEmail.toLowerCase().trim(),
            gsmNumber: customerPhone.trim() || undefined,
            identityNumber: DEFAULT_IDENTITY_NUMBER,
          },
          shippingAddress: {
            contactName: customerName.trim(),
            address: fullAddress,
            city: city.trim(),
            country: country.trim(),
            zipCode: postalCode.trim(),
          },
          billingAddress: {
            contactName: customerName.trim(),
            address: fullAddress,
            city: city.trim(),
            country: country.trim(),
            zipCode: postalCode.trim(),
          },
          acceptCommissionAndPayment,
          acceptKvkk,
        },
        token || undefined,
      );

      try {
        if (buyNowItem) window.sessionStorage.setItem('gp-buy-now-order', order.id);
        else window.sessionStorage.removeItem('gp-buy-now-order');
      } catch {
        // ignore
      }

      const isDemo = Boolean(checkout.demo || !checkout.paymentPageUrl);

      // Demo / test gateway: card already entered on this page → confirm and finish
      if (isDemo) {
        const res = await fetch(`${API_BASE}/payments/demo/confirm`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ scope: 'wholesale', orderId: order.id }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.message || 'Payment could not be completed.');
        }
        if (!buyNowItem) {
          await dispatch(clearCart());
        }
        router.push(
          `/wholesale/checkout/success?orderNumber=${encodeURIComponent(data.orderNumber || orderNumber || '')}`,
        );
        return;
      }

      // Live PayTR: open hosted payment (card is re-entered on PayTR’s secure page)
      setCheckoutFormContent(checkout.checkoutFormContent);
      setPaymentPageUrl(checkout.paymentPageUrl);
      setLivePayment({ transactionId: checkout.transactionId, orderNumber });
      setDemoOrder(null);
      setStage('paying');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error: unknown) {
      console.error('Order submission failed:', error);
      setSubmitError(
        error instanceof Error ? error.message : 'Failed to place order. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Loading state
  if (!isInitialized) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#18181B]"></div>
        </main>
        <Footer />
      </div>
    );
  }

  // PayTR hosted checkout stage.
  if (stage === 'paying' && (paymentPageUrl || checkoutFormContent || demoOrder)) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex flex-col">
        <Navbar />
        <main className="flex-1 w-full max-w-[900px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-6">
            <h1 className="text-2xl md:text-3xl font-bold text-[#0F172A] mb-2">{ui('Payment', 'Ödeme')}</h1>
            <p className="text-sm text-[#64748B]">
              {ui(
                'Your payment is taken securely through PayTR. Your card details are not stored on Gedikpaşa servers.',
                'Ödemeniz PayTR üzerinden güvenli şekilde alınmaktadır. Kart bilgileriniz Gedikpaşa sunucularında saklanmaz.',
              )}
            </p>
          </div>
          {demoOrder ? (
            <DemoPaymentPanel
              scope="wholesale"
              orderId={demoOrder.id}
              orderNumber={demoOrder.number}
              amount={demoOrder.amount}
              onPaid={(number) => router.push(`/wholesale/checkout/success?orderNumber=${encodeURIComponent(number || '')}`)}
              onBack={() => {
                setStage('form');
                setDemoOrder(null);
              }}
            />
          ) : (
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <CheckoutFormFrame
                checkoutFormContent={checkoutFormContent || undefined}
                paymentPageUrl={paymentPageUrl || undefined}
                transactionId={livePayment?.transactionId}
                onResult={async (result) => {
                  if (result === 'failed') {
                    router.push('/wholesale/checkout/failure?reason=payment_failed');
                    return;
                  }
                  if (!buyNowItem) await dispatch(clearCart());
                  router.push(
                    `/wholesale/checkout/success?orderNumber=${encodeURIComponent(livePayment?.orderNumber || '')}`,
                  );
                }}
              />
            </div>
          )}
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex flex-col">
      <Navbar />

      <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
        {/* Page Header */}
        <div className="mb-6 md:mb-8">
          <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-[#0F172A] mb-2">
            Checkout
          </h1>
          <p className="text-sm md:text-base text-[#64748B]">
            Complete your order
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="flex flex-col lg:grid lg:grid-cols-3 gap-6 lg:gap-8">
            {/* Order Summary - First on mobile */}
            <div className="lg:col-start-3 lg:col-span-1 lg:row-start-1">
              <div className="bg-white rounded-xl border border-gray-200 p-6 lg:sticky lg:top-36">
                <h2 className="text-lg font-semibold text-[#0F172A] mb-4">Order Summary</h2>
                {buyNowItem ? (
                  <p className="ws-co-note">
                    Buying this item now — your cart stays as it is.
                  </p>
                ) : null}

                {/* Order Items */}
                <div className="space-y-3 mb-4 max-h-64 overflow-y-auto">
                  {items.map((item, index) => {
                    const productName = isCartItem(item) ? item.product?.name : item.productName;
                    const productImage = isCartItem(item) ? item.product?.image : item.productImage;
                    const productSlug = isCartItem(item) ? item.product?.slug : item.productSlug;
                    const packLabel = isCartItem(item) ? item.packSize?.label : item.packLabel;
                    const piecesPerPack = Math.max(
                      1,
                      Number(isCartItem(item) ? item.packSize?.quantity : item.packQuantity) || 1,
                    );
                    const moqPieces = Math.max(
                      1,
                      Number(isCartItem(item) ? item.product?.minOrderQuantity : item.minOrderQuantity) || 1,
                    );
                    const minPacks = Math.max(1, Math.ceil(moqPieces / piecesPerPack));
                    const moqApplies = moqPieces > 1;
                    const packPrice = isCartItem(item) ? item.currentPackPrice : (item.packPrice || 0);
                    const itemTotal = isCartItem(item) ? item.itemTotal : (packPrice * item.quantity);

                    return (
                      <div key={index} className="space-y-1.5">
                        <div className="flex gap-3">
                          <div className="w-16 h-16 bg-white border border-gray-100 rounded-lg overflow-hidden flex-shrink-0 relative">
                            {productImage ? (
                              <Image
                                src={productImage}
                                alt={productName || 'Product'}
                                fill
                                className="object-contain"
                                sizes="64px"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-gray-400">
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-[#0F172A] truncate">
                              {productName}
                            </p>
                            <p className="text-xs text-[#64748B]">
                              {packLabel && `${packLabel} × `}{item.quantity}
                            </p>
                            <p className="text-sm font-medium text-[#0F172A] mt-1">
                              {formatPrice(itemTotal)}
                            </p>
                          </div>
                        </div>
                        {moqApplies ? (
                          <p className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] leading-snug text-amber-900">
                            {ui(
                              `Selected for this seller’s MOQ of ${moqPieces} pcs (min. ${minPacks} packs). To buy more, increase packages on the product page.`,
                              `Satıcının ${moqPieces} adetlik MOQ’su için seçildi (min. ${minPacks} koli). Daha fazla almak için ürün sayfasından koli sayısını artırın.`,
                            )}
                            {productSlug ? (
                              <>
                                {' '}
                                <Link
                                  href={`/wholesale/products/${productSlug}`}
                                  className="font-semibold underline underline-offset-2"
                                >
                                  {ui('Open product', 'Ürüne git')}
                                </Link>
                              </>
                            ) : null}
                          </p>
                        ) : null}
                      </div>
                    );
                  })}
                </div>

                {/* Redeem code */}
                <div className="space-y-2 border-t border-gray-200 pt-4">
                  <label htmlFor="redeemCode" className="block text-sm font-medium text-[#0F172A]">
                    {ui('Redeem code', 'Kupon kodu')}
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="redeemCode"
                      value={redeemInput}
                      onChange={(e) => setRedeemInput(e.target.value.toUpperCase())}
                      placeholder={ui('Enter code', 'Kod girin')}
                      className="min-w-0 flex-1 rounded-lg border border-gray-200 px-3 py-2 font-mono text-sm uppercase outline-none focus:ring-2 focus:ring-[#18181B]"
                    />
                    <button
                      type="button"
                      disabled={redeemBusy || !redeemInput.trim()}
                      onClick={async () => {
                        setRedeemBusy(true);
                        setRedeemMsg(null);
                        try {
                          const validateItems = items.map((item) => {
                            if (isCartItem(item)) {
                              return {
                                productId: item.productId,
                                quantity: item.quantity,
                                packPrice: item.currentPackPrice,
                                unitPrice: item.currentUnitPrice,
                                lineTotal: item.itemTotal,
                              };
                            }
                            return {
                              productId: item.productId,
                              quantity: item.quantity,
                              packPrice: item.packPrice,
                              unitPrice: item.unitPrice,
                              lineTotal: (item.packPrice || item.unitPrice || 0) * item.quantity,
                            };
                          });
                          const res = await redeemCodesApi.validate('wholesale', redeemInput.trim(), validateItems);
                          setRedeemCode(res.code);
                          setDiscountAmount(res.discountAmount);
                          setRedeemMsg(
                            ui(
                              `${res.discountPercent}% off applied (−${formatPrice(res.discountAmount)})`,
                              `%${res.discountPercent} indirim uygulandı (−${formatPrice(res.discountAmount)})`,
                            ),
                          );
                        } catch (err) {
                          setRedeemCode('');
                          setDiscountAmount(0);
                          setRedeemMsg(err instanceof Error ? err.message : ui('Invalid code', 'Geçersiz kod'));
                        } finally {
                          setRedeemBusy(false);
                        }
                      }}
                      className="rounded-lg bg-[#18181B] px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
                    >
                      {redeemBusy ? '…' : ui('Apply', 'Uygula')}
                    </button>
                  </div>
                  {redeemMsg ? (
                    <p className={`text-xs ${discountAmount > 0 ? 'text-emerald-700' : 'text-rose-600'}`}>{redeemMsg}</p>
                  ) : null}
                  {redeemCode ? (
                    <button
                      type="button"
                      className="text-xs font-semibold text-[#64748B] hover:text-[#0F172A]"
                      onClick={() => {
                        setRedeemCode('');
                        setRedeemInput('');
                        setDiscountAmount(0);
                        setRedeemMsg(null);
                      }}
                    >
                      {ui('Remove code', 'Kodu kaldır')}
                    </button>
                  ) : null}
                </div>

                {/* Totals */}
                <div className="space-y-3 pt-4 border-t border-gray-200">
                  <div className="flex justify-between text-sm">
                    <span className="text-[#64748B]">Subtotal</span>
                    <span className="font-medium text-[#0F172A]">{formatPrice(subtotal)}</span>
                  </div>
                  {discountAmount > 0 ? (
                    <div className="flex justify-between text-sm">
                      <span className="text-[#64748B]">
                        {ui('Discount', 'İndirim')}
                        {redeemCode ? ` (${redeemCode})` : ''}
                      </span>
                      <span className="font-medium text-emerald-700">−{formatPrice(discountAmount)}</span>
                    </div>
                  ) : null}
                  <div className="flex justify-between text-sm">
                    <span className="text-[#64748B]">Shipping</span>
                    <span className="font-medium text-[#16A34A]">Free</span>
                  </div>
                  <div className="flex justify-between pt-3 border-t border-gray-200">
                    <span className="text-base font-semibold text-[#0F172A]">Total</span>
                    <span className="text-xl font-bold text-[#0F172A]">{formatPrice(totalDue)}</span>
                  </div>
                </div>

                {/* Payment Method Info */}
                <div className="mt-4 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                  <p className="text-sm text-[#0F172A]">
                    <strong>{ui('Payment', 'Ödeme')}:</strong>{' '}
                    {ui('Enter your card and address, then place the order.', 'Kart ve adres bilgilerinizi girin, ardından siparişi verin.')}
                  </p>
                  <p className="mt-1 text-xs text-[#64748B]">
                    {ui('Card details are not stored on our servers.', 'Kart bilgileriniz sunucularımızda saklanmaz.')}
                  </p>
                </div>
              </div>
            </div>

            {/* Checkout Form */}
            <div className="lg:col-start-1 lg:col-span-2 lg:row-start-1 space-y-6">
              {/* Guest Notice */}
              {!isAuthenticated && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                  <p className="text-sm text-amber-800">
                    <Link href="/auth/login?redirect=%2Fwholesale%2Fcheckout" className="font-medium underline">Sign in</Link> for faster checkout and order tracking, or continue as guest below.
                  </p>
                </div>
              )}

              {isAuthenticated && savedDetails ? (
                <div className="ws-co-saved">
                  <span>
                    Filled in from your saved details. Check them before paying.
                  </span>
                  <Link href="/wholesale/account#checkout-details">Edit saved details</Link>
                </div>
              ) : null}

              {/* Contact Information */}
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <h2 className="text-lg font-semibold text-[#0F172A] mb-4">Contact Information</h2>

                <div className="space-y-4">
                  <div>
                    <label htmlFor="customerName" className="block text-sm font-medium text-[#0F172A] mb-1">
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      id="customerName"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className={`w-full h-11 px-4 rounded-lg border ${errors.customerName ? 'border-red-500' : 'border-gray-200'} bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent`}
                      placeholder="John Doe"
                    />
                    {errors.customerName && (
                      <p className="text-xs text-red-500 mt-1">{errors.customerName}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="customerEmail" className="block text-sm font-medium text-[#0F172A] mb-1">
                      Email <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      id="customerEmail"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      className={`w-full h-11 px-4 rounded-lg border ${errors.customerEmail ? 'border-red-500' : 'border-gray-200'} bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent`}
                      placeholder="john@example.com"
                    />
                    {errors.customerEmail && (
                      <p className="text-xs text-red-500 mt-1">{errors.customerEmail}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="customerPhone" className="block text-sm font-medium text-[#0F172A] mb-1">
                      Phone Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="tel"
                      id="customerPhone"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className={`w-full h-11 px-4 rounded-lg border ${errors.customerPhone ? 'border-red-500' : 'border-gray-200'} bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent`}
                      placeholder="+90 555 123 4567"
                    />
                    {errors.customerPhone && (
                      <p className="text-xs text-red-500 mt-1">{errors.customerPhone}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Shipping Address */}
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <h2 className="text-lg font-semibold text-[#0F172A] mb-4">
                  {ui('Shipping address', 'Teslimat adresi')} <span className="text-red-500">*</span>
                </h2>

                <div className="space-y-4">
                  <div>
                    <label htmlFor="addressLine1" className="block text-sm font-medium text-[#0F172A] mb-1">
                      Address Line 1 <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      id="addressLine1"
                      value={addressLine1}
                      onChange={(e) => setAddressLine1(e.target.value)}
                      className={`w-full h-11 px-4 rounded-lg border ${errors.addressLine1 ? 'border-red-500' : 'border-gray-200'} bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent`}
                      placeholder="Street address"
                    />
                    {errors.addressLine1 && (
                      <p className="text-xs text-red-500 mt-1">{errors.addressLine1}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="addressLine2" className="block text-sm font-medium text-[#0F172A] mb-1">
                      Address Line 2
                    </label>
                    <input
                      type="text"
                      id="addressLine2"
                      value={addressLine2}
                      onChange={(e) => setAddressLine2(e.target.value)}
                      className="w-full h-11 px-4 rounded-lg border border-gray-200 bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
                      placeholder="Apartment, suite, unit, etc. (optional)"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="city" className="block text-sm font-medium text-[#0F172A] mb-1">
                        City <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        id="city"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className={`w-full h-11 px-4 rounded-lg border ${errors.city ? 'border-red-500' : 'border-gray-200'} bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent`}
                        placeholder="Istanbul"
                      />
                      {errors.city && (
                        <p className="text-xs text-red-500 mt-1">{errors.city}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="state" className="block text-sm font-medium text-[#0F172A] mb-1">
                        State / Province
                      </label>
                      <input
                        type="text"
                        id="state"
                        value={state}
                        onChange={(e) => setState(e.target.value)}
                        className="w-full h-11 px-4 rounded-lg border border-gray-200 bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
                        placeholder="Marmara"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="postalCode" className="block text-sm font-medium text-[#0F172A] mb-1">
                        Postal Code <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        id="postalCode"
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        className={`w-full h-11 px-4 rounded-lg border ${errors.postalCode ? 'border-red-500' : 'border-gray-200'} bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent`}
                        placeholder="34000"
                      />
                      {errors.postalCode && (
                        <p className="text-xs text-red-500 mt-1">{errors.postalCode}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="country" className="block text-sm font-medium text-[#0F172A] mb-1">
                        Country
                      </label>
                      <input
                        type="text"
                        id="country"
                        value={country}
                        onChange={(e) => setCountry(e.target.value)}
                        className="w-full h-11 px-4 rounded-lg border border-gray-200 bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
                        placeholder="Turkey"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {isAuthenticated ? (
                <label className="ws-co-save">
                  <input type="checkbox" checked={saveDetails} onChange={(e) => setSaveDetails(e.target.checked)} />
                  <span>
                    <b>Save these details to my profile</b>
                    Next time your name, phone and delivery address are filled in automatically. You can edit them anytime in your profile.
                  </span>
                </label>
              ) : null}

              {/* Card details — required before place order */}
              <div className="rounded-xl border border-gray-200 bg-white p-6">
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold text-[#0F172A]">
                      {ui('Card details', 'Kart bilgileri')} <span className="text-red-500">*</span>
                    </h2>
                    <p className="mt-1 text-xs text-[#64748B]">
                      {ui(
                        'Enter your card to pay. We do not store card numbers.',
                        'Ödeme için kart bilgilerinizi girin. Kart numarası saklanmaz.',
                      )}
                    </p>
                  </div>
                  <svg
                    className="h-7 w-7 shrink-0 text-[#0F172A]"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    aria-hidden="true"
                  >
                    <rect x="2" y="5" width="20" height="14" rx="2" />
                    <path d="M2 10h20" />
                  </svg>
                </div>

                <div className="space-y-4">
                  <div>
                    <label htmlFor="cardName" className="mb-1 block text-sm font-medium text-[#0F172A]">
                      {ui('Name on card', 'Kart üzerindeki isim')} <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      id="cardName"
                      autoComplete="cc-name"
                      value={cardName}
                      onChange={(e) => setCardName(e.target.value)}
                      className={`h-11 w-full rounded-lg border bg-white px-4 text-[#0F172A] focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#18181B] ${
                        errors.cardName ? 'border-red-500' : 'border-gray-200'
                      }`}
                      placeholder="JOHN DOE"
                    />
                    {errors.cardName ? <p className="mt-1 text-xs text-red-500">{errors.cardName}</p> : null}
                  </div>

                  <div>
                    <label htmlFor="cardNumber" className="mb-1 block text-sm font-medium text-[#0F172A]">
                      {ui('Card number', 'Kart numarası')} <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      id="cardNumber"
                      inputMode="numeric"
                      autoComplete="cc-number"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                      className={`h-11 w-full rounded-lg border bg-white px-4 font-mono tracking-wider text-[#0F172A] focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#18181B] ${
                        errors.cardNumber ? 'border-red-500' : 'border-gray-200'
                      }`}
                      placeholder="4242 4242 4242 4242"
                    />
                    {errors.cardNumber ? <p className="mt-1 text-xs text-red-500">{errors.cardNumber}</p> : null}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="cardExpiry" className="mb-1 block text-sm font-medium text-[#0F172A]">
                        {ui('Expiry', 'Son kullanma')} <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        id="cardExpiry"
                        inputMode="numeric"
                        autoComplete="cc-exp"
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(formatCardExpiry(e.target.value))}
                        className={`h-11 w-full rounded-lg border bg-white px-4 text-[#0F172A] focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#18181B] ${
                          errors.cardExpiry ? 'border-red-500' : 'border-gray-200'
                        }`}
                        placeholder="MM/YY"
                      />
                      {errors.cardExpiry ? <p className="mt-1 text-xs text-red-500">{errors.cardExpiry}</p> : null}
                    </div>
                    <div>
                      <label htmlFor="cardCvc" className="mb-1 block text-sm font-medium text-[#0F172A]">
                        CVC <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="password"
                        id="cardCvc"
                        inputMode="numeric"
                        autoComplete="cc-csc"
                        value={cardCvc}
                        onChange={(e) => setCardCvc(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        className={`h-11 w-full rounded-lg border bg-white px-4 text-[#0F172A] focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#18181B] ${
                          errors.cardCvc ? 'border-red-500' : 'border-gray-200'
                        }`}
                        placeholder="123"
                      />
                      {errors.cardCvc ? <p className="mt-1 text-xs text-red-500">{errors.cardCvc}</p> : null}
                    </div>
                  </div>
                </div>
              </div>

              {/* Order Notes */}
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <h2 className="text-lg font-semibold text-[#0F172A] mb-4">Order Notes (Optional)</h2>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  className="w-full px-4 py-3 rounded-lg border border-gray-200 bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent resize-none"
                  placeholder="Any special instructions for your order..."
                />
              </div>

              {/* Error Message */}
              {submitError && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                  <p className="text-sm text-red-800">{submitError}</p>
                </div>
              )}

              {/* Legal consents (B2B: no distance-sales withdrawal right) */}
              <LegalConsentBlock
                showDistanceSales={false}
                acceptDistanceSales={false}
                acceptCommissionAndPayment={acceptCommissionAndPayment}
                acceptKvkk={acceptKvkk}
                onChange={handleConsentChange}
              />

              {/* Submit Button */}
              <div className="flex flex-col sm:flex-row gap-4">
                <Link
                  href="/wholesale/cart"
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-6 py-3 border border-gray-200 rounded-xl text-[#0F172A] font-medium hover:bg-gray-50 transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                  </svg>
                  Back to Cart
                </Link>
                <button
                  type="submit"
                  disabled={isSubmitting || !consentsOk}
                  className="flex-1 px-6 py-3 bg-[#18181B] text-white rounded-xl font-medium hover:bg-[#0F172A] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <>
                      <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Processing...
                    </>
                  ) : (
                    <>
                      {ui('Place order & pay', 'Sipariş ver ve öde')}
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </form>
      </main>

      <Footer />
    </div>
  );
}
