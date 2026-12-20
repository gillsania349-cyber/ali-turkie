'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSelector, useDispatch } from 'react-redux';
import Link from 'next/link';
import Image from 'next/image';
import RetailNavbar from '@/components/retail/RetailNavbar';
import RetailFooter from '@/components/retail/RetailFooter';
import { useAuth } from '@/contexts/AuthContext';
import { AppDispatch } from '@/store/store';
import {
  selectRetailCartItems,
  selectGuestRetailCartItems,
  selectRetailCartSummary,
  selectRetailCartIsInitialized,
  fetchRetailCart,
} from '@/store/slices/retailCartSlice';
import { tokenStorage } from '@/lib/auth';
import { paymentsApi, ApiError, redeemCodesApi } from '@/lib/api';
import LegalConsentBlock from '@/components/payments/LegalConsentBlock';
import CheckoutFormFrame from '@/components/payments/CheckoutFormFrame';
import DemoPaymentPanel from '@/components/payments/DemoPaymentPanel';
import { useUi } from '@/components/i18n/UiText';

interface FormErrors {
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  addressLine1?: string;
  city?: string;
  postalCode?: string;
  identityNumber?: string;
  consents?: string;
}

interface RetailOrderItem {
  productId: string;
  quantity: number;
  combinationKey?: string;
  unitPrice: number;
  productName: string;
  productSlug?: string;
  productImage?: string;
  brandName?: string;
  variationSelections?: Record<string, string>;
}

interface CreateRetailOrderData {
  customerEmail: string;
  customerName: string;
  customerPhone?: string;
  shippingAddress: {
    addressLine1: string;
    addressLine2?: string;
    city: string;
    state?: string;
    postalCode: string;
    country: string;
  };
  billingSameAsShipping: boolean;
  items: RetailOrderItem[];
  subtotal: number;
  shippingCost: number;
  totalAmount: number;
  notes?: string;
  paymentMethod: string;
  redeemCode?: string;
}

/**
 * Default PayTR-accepted placeholder for individual buyers who decline to share
 * their TC kimlik. PayTR requires the field but does not validate it for B2C.
 */
const DEFAULT_IDENTITY_NUMBER = '11111111111';

export default function RetailCheckoutPage() {
  const ui = useUi();
  const router = useRouter();
  const dispatch = useDispatch<AppDispatch>();
  const { user, isAuthenticated } = useAuth();

  const cartItems = useSelector(selectRetailCartItems);
  const guestItems = useSelector(selectGuestRetailCartItems);
  const summary = useSelector(selectRetailCartSummary);
  const isInitialized = useSelector(selectRetailCartIsInitialized);

  const isGuest = typeof window !== 'undefined' ? !tokenStorage.getAccessToken() : true;
  const items = isGuest ? guestItems : cartItems;

  const [redeemInput, setRedeemInput] = useState('');
  const [redeemCode, setRedeemCode] = useState('');
  const [discountAmount, setDiscountAmount] = useState(0);
  const [redeemMsg, setRedeemMsg] = useState<string | null>(null);
  const [redeemBusy, setRedeemBusy] = useState(false);
  const totalDue = Math.max(0, summary.subtotal - discountAmount);

  // Buyer form state
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [identityNumber, setIdentityNumber] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('Turkey');
  const [notes, setNotes] = useState('');
  const [billingSameAsShipping] = useState(true);

  // Legal consents (mandatory)
  const [acceptDistanceSales, setAcceptDistanceSales] = useState(false);
  const [acceptCommissionAndPayment, setAcceptCommissionAndPayment] = useState(false);
  const [acceptKvkk, setAcceptKvkk] = useState(false);

  // UI state
  const [stage, setStage] = useState<'form' | 'paying'>('form');
  const [demoOrder, setDemoOrder] = useState<{ id: string; number?: string; amount: number } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [checkoutFormContent, setCheckoutFormContent] = useState<string | null>(null);
  const [paymentPageUrl, setPaymentPageUrl] = useState<string | null>(null);
  const [livePayment, setLivePayment] = useState<{ transactionId: string; orderId: string; orderNumber?: string } | null>(null);

  useEffect(() => {
    if (!isInitialized) {
      dispatch(fetchRetailCart());
    }
  }, [dispatch, isInitialized]);

  useEffect(() => {
    if (isAuthenticated && user) {
      if ((user as { name?: string }).name) setCustomerName((user as { name?: string }).name as string);
      if (user.email) setCustomerEmail(user.email);
    }
  }, [isAuthenticated, user]);

  useEffect(() => {
    if (stage === 'form' && isInitialized && items.length === 0) {
      router.push('/retail/cart');
    }
  }, [isInitialized, items.length, router, stage]);

  const formatPrice = (price: number | undefined) => {
    if (price === undefined || price === null || isNaN(price)) return '₺0.00';
    return `₺${price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!customerName.trim()) newErrors.customerName = ui('Full name is required', 'Ad soyad zorunludur');
    if (!customerEmail.trim()) {
      newErrors.customerEmail = ui('Email is required', 'E-posta zorunludur');
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
      newErrors.customerEmail = ui('Enter a valid email address', 'Geçerli bir e-posta giriniz');
    }
    if (!addressLine1.trim()) newErrors.addressLine1 = ui('Address is required', 'Adres zorunludur');
    if (!city.trim()) newErrors.city = ui('City is required', 'Şehir zorunludur');
    if (!postalCode.trim()) newErrors.postalCode = ui('Postal code is required', 'Posta kodu zorunludur');

    if (identityNumber.trim() && !/^\d{11}$/.test(identityNumber.trim())) {
      newErrors.identityNumber = ui('TC identity number must be 11 digits', 'TC kimlik numarası 11 haneli olmalıdır');
    }

    if (!acceptCommissionAndPayment || !acceptKvkk || !acceptDistanceSales) {
      newErrors.consents = ui('Tick every consent to continue', 'Devam etmek için tüm onayları işaretlemelisiniz');
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleConsentChange = (
    key: 'distanceSales' | 'commissionAndPayment' | 'kvkk',
    value: boolean,
  ) => {
    if (key === 'distanceSales') setAcceptDistanceSales(value);
    if (key === 'commissionAndPayment') setAcceptCommissionAndPayment(value);
    if (key === 'kvkk') setAcceptKvkk(value);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    if (items.length === 0) {
      setSubmitError(ui('Your cart is empty', 'Sepetiniz boş'));
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const orderItems: RetailOrderItem[] = (items as any[]).map((item) => {
        if (isGuest) {
          return {
            productId: item.productId,
            quantity: item.quantity,
            combinationKey: item.combinationKey,
            unitPrice: item.unitPrice || 0,
            productName: item.productName || 'Unknown Product',
            productSlug: item.productSlug,
            productImage: item.productImage,
            brandName: item.brandName,
            variationSelections: item.variationSelections,
          };
        }
        return {
          productId: item.productId,
          quantity: item.quantity,
          combinationKey: item.combinationKey,
          unitPrice: item.currentUnitPrice || item.unit_price || 0,
          productName: item.product?.name || 'Unknown Product',
          productSlug: item.product?.slug,
          productImage: item.product?.image,
          brandName: item.product?.brand?.name,
          variationSelections: item.variationSelections,
        };
      });

      const orderData: CreateRetailOrderData = {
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
        subtotal: summary.subtotal,
        shippingCost: 0,
        totalAmount: totalDue,
        redeemCode: redeemCode || undefined,
        notes: notes.trim() || undefined,
        paymentMethod: 'paytr',
      };

      // 1. Create the order (payment_status='pending').
      const token = tokenStorage.getAccessToken();
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

      const orderResp = await fetch(`${API_URL}/retail/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` }),
        },
        body: JSON.stringify(orderData),
      });

      if (!orderResp.ok) {
        const error = await orderResp.json().catch(() => ({}));
        throw new Error(error.message || ui('Your order could not be created.', 'Sipariş oluşturulamadı.'));
      }
      const order = await orderResp.json();

      // 2. Open an PayTR Hosted Checkout Form for this order.
      const [firstName, ...rest] = customerName.trim().split(/\s+/);
      const surname = rest.length > 0 ? rest.join(' ') : firstName;

      const checkout = await paymentsApi.createCheckout(
        {
          orderScope: 'retail',
          orderId: order.id,
          amount: order.total_amount ?? order.totalAmount ?? totalDue,
          currency: 'TRY',
          buyer: {
            name: firstName || customerName,
            surname,
            email: customerEmail.toLowerCase().trim(),
            gsmNumber: customerPhone.trim() || undefined,
            identityNumber: identityNumber.trim() || DEFAULT_IDENTITY_NUMBER,
          },
          shippingAddress: {
            contactName: customerName.trim(),
            address: [addressLine1.trim(), addressLine2.trim()].filter(Boolean).join(', '),
            city: city.trim(),
            country: country.trim(),
            zipCode: postalCode.trim(),
          },
          billingAddress: {
            contactName: customerName.trim(),
            address: [addressLine1.trim(), addressLine2.trim()].filter(Boolean).join(', '),
            city: city.trim(),
            country: country.trim(),
            zipCode: postalCode.trim(),
          },
          acceptDistanceSalesContract: acceptDistanceSales,
          acceptCommissionAndPayment,
          acceptKvkk,
        },
        token || undefined,
      );

      setCheckoutFormContent(checkout.checkoutFormContent);
      setPaymentPageUrl(checkout.paymentPageUrl);
      setLivePayment({ transactionId: checkout.transactionId, orderId: order.id, orderNumber: order.orderNumber || order.order_number });
      setDemoOrder(
        checkout.demo || !checkout.paymentPageUrl
          ? { id: order.id, number: order.orderNumber || order.order_number, amount: Number(order.total_amount ?? order.totalAmount ?? totalDue) }
          : null,
      );
      setStage('paying');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error: unknown) {
      console.error('Checkout failed', error);
      const message =
        error instanceof ApiError
          ? error.message
          : error instanceof Error
            ? error.message
            : ui('The payment could not be started. Please try again.', 'Ödeme başlatılamadı. Lütfen tekrar deneyin.');
      setSubmitError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isInitialized) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <RetailNavbar />
        <main className="flex-1 flex items-center justify-center lg:ml-16">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[var(--gp-acc,#7A2E4A)]"></div>
        </main>
        <RetailFooter />
      </div>
    );
  }

  // -----------------------------------------------------------------------
  // STAGE: paying  →  render the PayTR Hosted Checkout Form iframe.
  // -----------------------------------------------------------------------
  if (stage === 'paying' && demoOrder) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <RetailNavbar />
        <main className="flex-1 w-full retail-shell retail-shell-narrow py-8">
          <DemoPaymentPanel
            scope="retail"
            orderId={demoOrder.id}
            orderNumber={demoOrder.number}
            amount={demoOrder.amount}
            onPaid={(number) =>
              router.push(`/retail/checkout/success?orderNumber=${encodeURIComponent(number || '')}&orderId=${encodeURIComponent(demoOrder.id)}`)
            }
            onBack={() => {
              setStage('form');
              setDemoOrder(null);
            }}
          />
        </main>
        <RetailFooter />
      </div>
    );
  }

  if (stage === 'paying' && (paymentPageUrl || checkoutFormContent)) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <RetailNavbar />
        <main className="flex-1 w-full retail-shell retail-shell-narrow py-8">
          <div className="mb-6">
            <h1 className="text-2xl md:text-3xl font-bold text-[#0F172A] mb-2">
              {ui('Payment', 'Ödeme')}
            </h1>
            <p className="text-sm text-[#64748B]">
              {ui(
                'Your payment is taken securely through PayTR. Your card details are not stored on Gedikpaşa servers.',
                'Ödemeniz PayTR üzerinden güvenli şekilde alınmaktadır. Kart bilgileriniz Gedikpaşa sunucularında saklanmaz.',
              )}
            </p>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <CheckoutFormFrame
              checkoutFormContent={checkoutFormContent || undefined}
              paymentPageUrl={paymentPageUrl || undefined}
              transactionId={livePayment?.transactionId}
              onResult={(result) =>
                router.push(
                  result === 'paid'
                    ? `/retail/checkout/success?orderNumber=${encodeURIComponent(livePayment?.orderNumber || '')}&orderId=${encodeURIComponent(livePayment?.orderId || '')}`
                    : '/retail/checkout/failure?reason=payment_failed',
                )
              }
            />
          </div>
          <button
            type="button"
            onClick={() => {
              setStage('form');
              setCheckoutFormContent(null);
              setPaymentPageUrl(null);
            }}
            className="mt-4 text-sm text-[#64748B] underline"
          >
            {ui('← Edit details', '← Bilgileri düzenle')}
          </button>
        </main>
        <RetailFooter />
      </div>
    );
  }

  // -----------------------------------------------------------------------
  // STAGE: form
  // -----------------------------------------------------------------------
  return (
    <div className="min-h-screen bg-white flex flex-col">
      <RetailNavbar />

      <main className="flex-1 w-full retail-shell retail-shell-page py-8 md:py-12 pb-20 lg:pb-8">
        <div className="mb-6 md:mb-8">
          <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-[#0F172A] mb-2">
            Checkout
          </h1>
          <p className="text-sm md:text-base text-[#64748B]">
            {ui('Fill in your details, then pay securely with PayTR.', 'Bilgilerinizi doldurun, PayTR ile güvenli ödemeye geçin.')}
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="flex flex-col lg:grid lg:grid-cols-3 gap-6 lg:gap-8">
            {/* Order Summary */}
            <div className="lg:col-start-3 lg:col-span-1 lg:row-start-1">
              <div className="bg-white rounded-xl border border-gray-200 p-6 lg:sticky lg:top-36">
                <h2 className="text-lg font-semibold text-[#0F172A] mb-4">Order Summary</h2>

                <div className="space-y-3 mb-4 max-h-64 overflow-y-auto">
                  {items.map((item: any, index) => {
                    const productName = isGuest ? item.productName : item.product?.name;
                    const productImage = isGuest ? item.productImage : item.product?.image;
                    const unitPrice = isGuest ? item.unitPrice || 0 : item.unit_price || 0;
                    const itemTotal = unitPrice * item.quantity;

                    return (
                      <div key={index} className="flex gap-3">
                        <div className="w-16 h-16 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0 relative">
                          {productImage ? (
                            <Image src={productImage} alt={productName || 'Product'} fill className="object-contain bg-white" sizes="64px" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-gray-400">
                              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-[#0F172A] truncate">{productName}</p>
                          <p className="text-xs text-[#64748B]">Qty: {item.quantity}</p>
                          <p className="text-sm font-medium text-[#0F172A] mt-1">{formatPrice(itemTotal)}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="space-y-2 border-t border-gray-200 pt-4">
                  <label htmlFor="retailRedeemCode" className="block text-sm font-medium text-[#0F172A]">
                    {ui('Redeem code', 'Kupon kodu')}
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="retailRedeemCode"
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
                          const validateItems = items.map((item: any) => ({
                            productId: item.productId,
                            quantity: item.quantity,
                            unitPrice: item.currentUnitPrice || item.unit_price || item.unitPrice || 0,
                            lineTotal:
                              item.itemTotal ||
                              (item.currentUnitPrice || item.unit_price || item.unitPrice || 0) * item.quantity,
                          }));
                          const res = await redeemCodesApi.validate('retail', redeemInput.trim(), validateItems);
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

                <div className="space-y-3 pt-4 border-t border-gray-200">
                  <div className="flex justify-between text-sm">
                    <span className="text-[#64748B]">Subtotal</span>
                    <span className="font-medium text-[#0F172A]">{formatPrice(summary.subtotal)}</span>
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

                <div className="mt-4 p-3 bg-[#FBF7F8] border border-[#EADDE2] rounded-lg flex items-center gap-3">
                  <svg
                    className="h-8 w-8 shrink-0 text-[#0F172A]"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    aria-hidden="true"
                  >
                    <rect x="3" y="11" width="18" height="10" rx="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                  <div>
                    <p className="text-sm font-medium text-[#5C2238]">{ui('Pay with PayTR', 'PayTR ile öde')}</p>
                    <p className="text-xs text-[var(--gp-acc,#7A2E4A)] mt-0.5">
                      {ui('Credit/debit card · 3D Secure · Instalments', 'Kredi/banka kartı · 3D Secure · Taksit')}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Checkout Form */}
            <div className="lg:col-start-1 lg:col-span-2 lg:row-start-1 space-y-6">
              {!isAuthenticated && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                  <p className="text-sm text-amber-800">
                    <Link href="/auth/login?redirect=%2Fretail%2Fcheckout" className="font-medium underline">Sign in</Link> for faster checkout and order tracking, or continue as guest below.
                  </p>
                </div>
              )}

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
                      className={`w-full h-11 px-4 rounded-lg border ${errors.customerName ? 'border-red-500' : 'border-gray-200'} bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[var(--gp-acc,#7A2E4A)] focus:border-transparent`}
                      placeholder="Ad Soyad"
                    />
                    {errors.customerName && <p className="text-xs text-red-500 mt-1">{errors.customerName}</p>}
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
                      className={`w-full h-11 px-4 rounded-lg border ${errors.customerEmail ? 'border-red-500' : 'border-gray-200'} bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[var(--gp-acc,#7A2E4A)] focus:border-transparent`}
                      placeholder="ornek@eposta.com"
                    />
                    {errors.customerEmail && <p className="text-xs text-red-500 mt-1">{errors.customerEmail}</p>}
                  </div>

                  <div>
                    <label htmlFor="customerPhone" className="block text-sm font-medium text-[#0F172A] mb-1">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      id="customerPhone"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="w-full h-11 px-4 rounded-lg border border-gray-200 bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[var(--gp-acc,#7A2E4A)] focus:border-transparent"
                      placeholder="+90 555 123 4567"
                    />
                  </div>

                  <div>
                    <label htmlFor="identityNumber" className="block text-sm font-medium text-[#0F172A] mb-1">
                      {ui('TC identity number', 'T.C. Kimlik No')} <span className="text-[#94A3B8] text-xs">{ui('(optional)', '(opsiyonel)')}</span>
                    </label>
                    <input
                      type="text"
                      id="identityNumber"
                      inputMode="numeric"
                      maxLength={11}
                      value={identityNumber}
                      onChange={(e) => setIdentityNumber(e.target.value.replace(/\D/g, ''))}
                      className={`w-full h-11 px-4 rounded-lg border ${errors.identityNumber ? 'border-red-500' : 'border-gray-200'} bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[var(--gp-acc,#7A2E4A)] focus:border-transparent`}
                      placeholder={ui('11-digit identity number', '11 haneli kimlik numarası')}
                    />
                    {errors.identityNumber ? (
                      <p className="text-xs text-red-500 mt-1">{errors.identityNumber}</p>
                    ) : (
                      <p className="text-xs text-[#94A3B8] mt-1">
                        {ui('Used for your invoice. You can still pay without it.', 'Fatura için kullanılır. Girilmezse ödeme yine de tamamlanır.')}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Shipping Address */}
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <h2 className="text-lg font-semibold text-[#0F172A] mb-4">Shipping Address</h2>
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
                      className={`w-full h-11 px-4 rounded-lg border ${errors.addressLine1 ? 'border-red-500' : 'border-gray-200'} bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[var(--gp-acc,#7A2E4A)] focus:border-transparent`}
                      placeholder="Sokak adresi"
                    />
                    {errors.addressLine1 && <p className="text-xs text-red-500 mt-1">{errors.addressLine1}</p>}
                  </div>
                  <div>
                    <label htmlFor="addressLine2" className="block text-sm font-medium text-[#0F172A] mb-1">Address Line 2</label>
                    <input
                      type="text"
                      id="addressLine2"
                      value={addressLine2}
                      onChange={(e) => setAddressLine2(e.target.value)}
                      className="w-full h-11 px-4 rounded-lg border border-gray-200 bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[var(--gp-acc,#7A2E4A)] focus:border-transparent"
                      placeholder="Daire, kat, vb. (opsiyonel)"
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
                        className={`w-full h-11 px-4 rounded-lg border ${errors.city ? 'border-red-500' : 'border-gray-200'} bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[var(--gp-acc,#7A2E4A)] focus:border-transparent`}
                        placeholder="İstanbul"
                      />
                      {errors.city && <p className="text-xs text-red-500 mt-1">{errors.city}</p>}
                    </div>
                    <div>
                      <label htmlFor="state" className="block text-sm font-medium text-[#0F172A] mb-1">State / Province</label>
                      <input
                        type="text"
                        id="state"
                        value={state}
                        onChange={(e) => setState(e.target.value)}
                        className="w-full h-11 px-4 rounded-lg border border-gray-200 bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[var(--gp-acc,#7A2E4A)] focus:border-transparent"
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
                        className={`w-full h-11 px-4 rounded-lg border ${errors.postalCode ? 'border-red-500' : 'border-gray-200'} bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[var(--gp-acc,#7A2E4A)] focus:border-transparent`}
                        placeholder="34000"
                      />
                      {errors.postalCode && <p className="text-xs text-red-500 mt-1">{errors.postalCode}</p>}
                    </div>
                    <div>
                      <label htmlFor="country" className="block text-sm font-medium text-[#0F172A] mb-1">Country</label>
                      <input
                        type="text"
                        id="country"
                        value={country}
                        onChange={(e) => setCountry(e.target.value)}
                        className="w-full h-11 px-4 rounded-lg border border-gray-200 bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[var(--gp-acc,#7A2E4A)] focus:border-transparent"
                        placeholder="Turkey"
                      />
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
                  className="w-full px-4 py-3 rounded-lg border border-gray-200 bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[var(--gp-acc,#7A2E4A)] focus:border-transparent resize-none"
                  placeholder={ui('Notes for your order...', 'Siparişiniz için özel notlar...')}
                />
              </div>

              {/* Legal consents */}
              <LegalConsentBlock
                showDistanceSales
                acceptDistanceSales={acceptDistanceSales}
                acceptCommissionAndPayment={acceptCommissionAndPayment}
                acceptKvkk={acceptKvkk}
                onChange={handleConsentChange}
              />
              {errors.consents && (
                <p className="text-xs text-red-500 -mt-2">{errors.consents}</p>
              )}

              {submitError && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                  <p className="text-sm text-red-800">{submitError}</p>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-4">
                <Link
                  href="/retail/cart"
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-6 py-3 border border-gray-200 rounded-xl text-[#0F172A] font-medium hover:bg-gray-50 transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                  </svg>
                  Back to Cart
                </Link>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 px-6 py-3 bg-[#18181B] !text-white rounded-xl font-medium hover:bg-black transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <>
                      <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      {ui('Processing...', 'İşleniyor...')}
                    </>
                  ) : (
                    <>
                      {ui('Continue to secure PayTR payment', 'PayTR ile güvenli ödemeye geç')}
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                      </svg>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </form>
      </main>

      <RetailFooter />
    </div>
  );
}
