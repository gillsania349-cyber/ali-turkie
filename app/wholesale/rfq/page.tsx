'use client';

import ThemedSelect from '@/components/ui/ThemedSelect';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import WsIcon from '@/components/wholesale/WsIcon';
import { TranslatedText } from '@/components/i18n/TranslatedText';
import { useUi } from '@/components/i18n/UiText';
import { tokenStorage } from '@/lib/auth';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  fetchCategories,
  selectCategoriesFor,
  shouldFetchCategoriesFor,
} from '@/store/slices/categoriesSlice';

const MAX_IMAGES = 3;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const DESCRIPTION_LIMIT = 1000;

type RfqForm = {
  product: string;
  category: string;
  quantity: string;
  unit: string;
  targetPrice: string;
  city: string;
  paymentTerm: string;
  description: string;
  company: string;
  contactName: string;
  contact: string;
};

const EMPTY_FORM: RfqForm = {
  product: '',
  category: '',
  quantity: '',
  unit: 'pieces',
  targetPrice: '',
  city: '',
  paymentTerm: '',
  description: '',
  company: '',
  contactName: '',
  contact: '',
};

type Upload = { id: string; file: File; url: string };

export default function WholesaleRfqPage() {
  const ui = useUi();
  const dispatch = useAppDispatch();
  const categories = useAppSelector(selectCategoriesFor('wholesale'));
  const shouldFetch = useAppSelector(shouldFetchCategoriesFor('wholesale'));
  const [form, setForm] = useState<RfqForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof RfqForm, string>>>({});
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [uploadError, setUploadError] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<(RfqForm & { reference: string }) | null>(null);
  const [submitError, setSubmitError] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (shouldFetch) dispatch(fetchCategories('wholesale'));
  }, [dispatch, shouldFetch]);

  // Release object URLs when previews go away.
  useEffect(() => () => uploads.forEach((u) => URL.revokeObjectURL(u.url)), [uploads]);

  const set = <K extends keyof RfqForm>(key: K, value: RfqForm[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const units = [
    { value: 'pieces', label: ui('pieces', 'adet') },
    { value: 'packs', label: ui('packs', 'paket') },
    { value: 'boxes', label: ui('boxes', 'koli') },
    { value: 'pairs', label: ui('pairs', 'çift') },
    { value: 'kg', label: 'kg' },
  ];

  const paymentTerms = [
    { value: '', label: ui('Not specified', 'Belirtilmedi') },
    { value: 'advance', label: ui('Advance payment', 'Peşin ödeme') },
    { value: '30', label: ui('30 days', '30 gün vade') },
    { value: '60', label: ui('60 days', '60 gün vade') },
    { value: '90', label: ui('90 days', '90 gün vade') },
  ];

  const addFiles = (files: FileList | File[]) => {
    setUploadError('');
    const incoming = Array.from(files);
    const accepted: Upload[] = [];
    for (const file of incoming) {
      if (uploads.length + accepted.length >= MAX_IMAGES) {
        setUploadError(ui(`You can add up to ${MAX_IMAGES} images.`, `En fazla ${MAX_IMAGES} görsel ekleyebilirsiniz.`));
        break;
      }
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
        setUploadError(ui('Only JPG, PNG or WEBP images are allowed.', 'Yalnızca JPG, PNG veya WEBP görseller yüklenebilir.'));
        continue;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        setUploadError(ui('Each image must be 5 MB or smaller.', 'Her görsel en fazla 5 MB olmalıdır.'));
        continue;
      }
      accepted.push({ id: `${file.name}-${file.size}-${file.lastModified}`, file, url: URL.createObjectURL(file) });
    }
    if (accepted.length) setUploads((prev) => [...prev, ...accepted]);
  };

  const removeUpload = (id: string) => {
    setUploads((prev) => prev.filter((u) => u.id !== id));
  };

  const validate = () => {
    const next: Partial<Record<keyof RfqForm, string>> = {};
    const required = ui('This field is required.', 'Bu alan zorunludur.');
    if (!form.product.trim()) next.product = required;
    if (!form.category) next.category = ui('Choose a category.', 'Bir kategori seçin.');
    if (!form.quantity.trim() || Number(form.quantity) <= 0) {
      next.quantity = ui('Enter a quantity greater than 0.', '0’dan büyük bir miktar girin.');
    }
    if (!form.city.trim()) next.city = required;
    if (form.description.trim().length < 20) {
      next.description = ui('Add at least 20 characters so suppliers can quote accurately.', 'Tedarikçilerin doğru teklif verebilmesi için en az 20 karakter yazın.');
    }
    if (!form.company.trim()) next.company = required;
    const contact = form.contact.trim();
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
    const isPhone = /^[+\d][\d\s()-]{8,}$/.test(contact);
    if (!isEmail && !isPhone) next.contact = ui('Enter a valid phone number or email.', 'Geçerli bir telefon veya e-posta girin.');
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!validate()) {
      document.querySelector('.ws-rfq-field.has-error')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setSubmitting(true);
    setSubmitError('');
    const token = tokenStorage.getAccessToken();
    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/wholesale/rfq`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(form),
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.message || '');
        setSubmitted({ ...form, reference: data.reference });
        window.scrollTo({ top: 0, behavior: 'smooth' });
      })
      .catch((err) =>
        setSubmitError(
          (err instanceof Error && err.message) || ui('Your request could not be sent. Please try again.', 'Talebiniz gönderilemedi. Lütfen tekrar deneyin.'),
        ),
      )
      .finally(() => setSubmitting(false));
  };

  const startOver = () => {
    setForm(EMPTY_FORM);
    setUploads([]);
    setErrors({});
    setSubmitted(null);
  };

  const step = submitted ? 2 : 1;
  const categoryName = (slug: string) => categories.find((c) => c.slug === slug)?.name || slug;
  const unitLabel = (value: string) => units.find((u) => u.value === value)?.label || value;

  const field = (key: keyof RfqForm, label: string, control: React.ReactNode, opts?: { hint?: string; optional?: boolean; wide?: boolean }) => (
    <div className={`ws-rfq-field${opts?.wide ? ' is-wide' : ''}${errors[key] ? ' has-error' : ''}`}>
      <label htmlFor={`rfq-${key}`}>
        {label}
        {opts?.optional ? <small>{ui('optional', 'isteğe bağlı')}</small> : <i aria-hidden="true">*</i>}
        {opts?.hint ? <small>{opts.hint}</small> : null}
      </label>
      {control}
      {errors[key] ? <p className="ws-rfq-err">{errors[key]}</p> : null}
    </div>
  );

  return (
    <>
      <Navbar />

      <section className="ws-rfq-hero">
        <div className="ws-rfq-hero-glow" />
        <div className="wholesale-shell ws-rfq-hero-inner">
          <nav className="ws-rfq-crumbs" aria-label="Breadcrumb">
            <Link href="/wholesale">{ui('Home', 'Anasayfa')}</Link>
            <span>/</span>
            <span>{ui('Request a quote', 'Teklif iste')}</span>
          </nav>
          <span className="ws-rfq-hero-tag">
            <WsIcon name="description" />
            RFQ · {ui('Request for quotation', 'Teklif talebi')}
          </span>
          <h1>{ui('Request a custom quotation', 'Özel teklif isteyin')}</h1>
          <p>
            {ui(
              'Need a custom quantity, payment terms or private-label production outside the listed prices? Describe it once — we forward it to matching verified suppliers in your category.',
              'Listelenen fiyatların dışında özel miktar, ödeme vadesi veya özel üretim mi gerekiyor? İhtiyacınızı bir kez yazın — kategorinizdeki uygun doğrulanmış tedarikçilere iletelim.',
            )}
          </p>
          <ol className="ws-rfq-steps2" aria-label={ui('Progress', 'İlerleme')}>
            {[
              ui('Describe your need', 'İhtiyacı tanımlayın'),
              ui('Sent to suppliers', 'Tedarikçilere iletilir'),
              ui('Compare offers', 'Teklifleri karşılaştırın'),
            ].map((label, index) => {
              const n = index + 1;
              const state = n < step ? 'done' : n === step ? 'on' : '';
              return (
                <li key={label} className={state}>
                  <span>{n < step ? <WsIcon name="verified" /> : n}</span>
                  {label}
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <main className="wholesale-shell ws-rfq-main">
        {submitted ? (
          <div className="ws-rfq-done">
            <div className="ws-rfq-done-ico">
              <WsIcon name="verified" />
            </div>
            <h2>{ui('Your request has been received!', 'Talebiniz alındı!')}</h2>
            <p>
              {ui(
                'Our team will review it and share it with verified suppliers in the selected category. Offers will reach you by',
                'Ekibimiz talebinizi inceleyip seçilen kategorideki doğrulanmış tedarikçilerle paylaşacak. Teklifler size şu kanaldan ulaşacak:',
              )}{' '}
              <b>{submitted.contact}</b>.
            </p>

            <dl className="ws-rfq-summary">
              {submitted.reference ? (
                <div>
                  <dt>{ui('Reference', 'Referans')}</dt>
                  <dd>
                    <b>{submitted.reference}</b>
                  </dd>
                </div>
              ) : null}
              <div>
                <dt>{ui('Product', 'Ürün')}</dt>
                <dd>{submitted.product}</dd>
              </div>
              <div>
                <dt>{ui('Category', 'Kategori')}</dt>
                <dd>
                  <TranslatedText text={categoryName(submitted.category)} />
                </dd>
              </div>
              <div>
                <dt>{ui('Quantity', 'Miktar')}</dt>
                <dd>
                  {submitted.quantity} {unitLabel(submitted.unit)}
                </dd>
              </div>
              <div>
                <dt>{ui('Delivery', 'Teslimat')}</dt>
                <dd>{submitted.city}</dd>
              </div>
            </dl>

            <div className="ws-rfq-done-actions">
              <Link href="/wholesale/products" className="ws-rfq-submit">
                {ui('Return to catalog', 'Kataloğa dön')}
                <WsIcon name="arrow" />
              </Link>
              <button type="button" className="ws-rfq-secondary" onClick={startOver}>
                {ui('Send another request', 'Yeni talep gönder')}
              </button>
            </div>
          </div>
        ) : (
          <div className="ws-rfq-layout">
            <form className="ws-rfq-card" onSubmit={onSubmit} noValidate>
              <div className="ws-rfq-banner">
                <span>
                  <WsIcon name="verified_user" />
                </span>
                <p>
                  {ui('Your request goes to', 'Talebiniz')} <b>{ui('verified', 'doğrulanmış')}</b>{' '}
                  {ui(
                    'suppliers in the category you choose — no need to contact them one by one.',
                    'tedarikçilere seçtiğiniz kategori üzerinden iletilir — tek tek aramanıza gerek yok.',
                  )}
                </p>
              </div>

              <fieldset className="ws-rfq-group">
                <legend>
                  <span>1</span>
                  {ui('What do you need?', 'Neye ihtiyacınız var?')}
                </legend>
                <div className="ws-rfq-grid">
                  {field(
                    'product',
                    ui('Product / service name', 'Ürün / hizmet adı'),
                    <input
                      id="rfq-product"
                      value={form.product}
                      onChange={(e) => set('product', e.target.value)}
                      placeholder={ui("e.g. mixed-size men's sneakers", 'örn. karışık beden erkek sneaker')}
                    />,
                  )}
                  {field(
                    'category',
                    ui('Category', 'Kategori'),
                    <ThemedSelect
                      id="rfq-category"
                      value={form.category}
                      onChange={(v) => set('category', v)}
                      placeholder={ui('Choose a category', 'Kategori seçin')}
                      options={categories.map((c) => ({ value: c.slug, label: c.name }))}
                    />,
                  )}
                  {field(
                    'quantity',
                    ui('Quantity', 'Miktar'),
                    <div className="ws-rfq-combo">
                      <input
                        id="rfq-quantity"
                        type="number"
                        min={1}
                        inputMode="numeric"
                        value={form.quantity}
                        onChange={(e) => set('quantity', e.target.value)}
                        placeholder="500"
                      />
                      <ThemedSelect
                        className="ws-rfq-unit"
                        ariaLabel={ui('Unit', 'Birim')}
                        align="right"
                        value={form.unit}
                        onChange={(v) => set('unit', v)}
                        options={units}
                      />
                    </div>,
                  )}
                  {field(
                    'targetPrice',
                    ui('Target unit price', 'Hedef birim fiyat'),
                    <div className="ws-rfq-prefix">
                      <span>₺</span>
                      <input
                        id="rfq-targetPrice"
                        type="number"
                        min={0}
                        step="0.01"
                        inputMode="decimal"
                        value={form.targetPrice}
                        onChange={(e) => set('targetPrice', e.target.value)}
                        placeholder={ui('e.g. 180', 'örn. 180')}
                      />
                    </div>,
                    { optional: true },
                  )}
                  {field(
                    'description',
                    ui('Detailed description', 'Detaylı açıklama'),
                    <>
                      <textarea
                        id="rfq-description"
                        rows={5}
                        maxLength={DESCRIPTION_LIMIT}
                        value={form.description}
                        onChange={(e) => set('description', e.target.value)}
                        placeholder={ui(
                          'Colour, material, size breakdown, custom printing / private label, packaging preference...',
                          'Renk, malzeme, beden dağılımı, özel baskı / özel etiket, paketleme tercihi...',
                        )}
                      />
                      <span className="ws-rfq-count">
                        {form.description.length}/{DESCRIPTION_LIMIT}
                      </span>
                    </>,
                    { wide: true },
                  )}
                </div>

                <div className="ws-rfq-field is-wide">
                  <label>
                    {ui('Sample product images', 'Örnek ürün görseli')}
                    <small>
                      {ui(`optional · up to ${MAX_IMAGES}`, `isteğe bağlı · en fazla ${MAX_IMAGES}`)}
                    </small>
                  </label>
                  <div
                    className={`ws-rfq-drop${dragOver ? ' is-over' : ''}${uploads.length >= MAX_IMAGES ? ' is-full' : ''}`}
                    role="button"
                    tabIndex={0}
                    onClick={() => uploads.length < MAX_IMAGES && fileInput.current?.click()}
                    onKeyDown={(e) => {
                      if ((e.key === 'Enter' || e.key === ' ') && uploads.length < MAX_IMAGES) {
                        e.preventDefault();
                        fileInput.current?.click();
                      }
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOver(true);
                    }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragOver(false);
                      addFiles(e.dataTransfer.files);
                    }}
                  >
                    <span className="ws-rfq-drop-ico">
                      <WsIcon name="inventory_2" />
                    </span>
                    <b>
                      {uploads.length >= MAX_IMAGES
                        ? ui('Image limit reached', 'Görsel sınırına ulaşıldı')
                        : ui('Click to upload or drag images here', 'Yüklemek için tıklayın veya görselleri buraya sürükleyin')}
                    </b>
                    <span>JPG, PNG, WEBP · {ui('max. 5 MB each', 'her biri en fazla 5 MB')}</span>
                    <input
                      ref={fileInput}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      hidden
                      onChange={(e) => {
                        if (e.target.files) addFiles(e.target.files);
                        e.target.value = '';
                      }}
                    />
                  </div>
                  {uploadError ? <p className="ws-rfq-err">{uploadError}</p> : null}
                  {uploads.length ? (
                    <ul className="ws-rfq-thumbs">
                      {uploads.map((u) => (
                        <li key={u.id}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={u.url} alt={u.file.name} />
                          <button type="button" onClick={() => removeUpload(u.id)} aria-label={ui('Remove image', 'Görseli kaldır')}>
                            ×
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </fieldset>

              <fieldset className="ws-rfq-group">
                <legend>
                  <span>2</span>
                  {ui('Delivery & terms', 'Teslimat ve koşullar')}
                </legend>
                <div className="ws-rfq-grid">
                  {field(
                    'city',
                    ui('Delivery city', 'Teslimat şehri'),
                    <input
                      id="rfq-city"
                      value={form.city}
                      onChange={(e) => set('city', e.target.value)}
                      placeholder={ui('e.g. Istanbul', 'örn. İstanbul')}
                      autoComplete="address-level2"
                    />,
                  )}
                  {field(
                    'paymentTerm',
                    ui('Preferred payment term', 'İstenen vade'),
                    <ThemedSelect
                      id="rfq-paymentTerm"
                      value={form.paymentTerm}
                      onChange={(v) => set('paymentTerm', v)}
                      options={paymentTerms}
                    />,
                    { optional: true },
                  )}
                </div>
              </fieldset>

              <fieldset className="ws-rfq-group">
                <legend>
                  <span>3</span>
                  {ui('Your business', 'İşletme bilgileri')}
                </legend>
                <div className="ws-rfq-grid">
                  {field(
                    'company',
                    ui('Company name', 'Firma adı'),
                    <input
                      id="rfq-company"
                      value={form.company}
                      onChange={(e) => set('company', e.target.value)}
                      placeholder={ui('Your company name', 'Firma adınız')}
                      autoComplete="organization"
                    />,
                  )}
                  {field(
                    'contactName',
                    ui('Contact person', 'Yetkili kişi'),
                    <input
                      id="rfq-contactName"
                      value={form.contactName}
                      onChange={(e) => set('contactName', e.target.value)}
                      placeholder={ui('Full name', 'Ad soyad')}
                      autoComplete="name"
                    />,
                    { optional: true },
                  )}
                  {field(
                    'contact',
                    ui('Phone or email', 'Telefon veya e-posta'),
                    <input
                      id="rfq-contact"
                      value={form.contact}
                      onChange={(e) => set('contact', e.target.value)}
                      placeholder="05XX XXX XX XX / you@company.com"
                    />,
                    { wide: true },
                  )}
                </div>
              </fieldset>

              {submitError ? (
                <p role="alert" style={{ color: '#be123c', fontSize: 14, margin: '0 0 12px' }}>
                  {submitError}
                </p>
              ) : null}
              <div className="ws-rfq-actions">
                <p>
                  {ui('By sending, you agree to our', 'Göndererek şunu kabul edersiniz:')}{' '}
                  <Link href="/legal/privacy">{ui('Privacy Policy', 'Gizlilik Politikası')}</Link>.
                </p>
                <button type="submit" className="ws-rfq-submit" disabled={submitting}>
                  {submitting ? <span className="ws-rfq-spinner" aria-hidden="true" /> : <WsIcon name="description" />}
                  {submitting
                    ? ui('Sending...', 'Gönderiliyor...')
                    : ui('Send request to suppliers', 'Talebi tedarikçilere gönder')}
                </button>
              </div>
            </form>

            <aside className="ws-rfq-aside">
              <div className="ws-rfq-side-card ws-rfq-side-card--dark">
                <h2>{ui('How RFQ works', 'RFQ nasıl çalışır?')}</h2>
                <ol>
                  <li>
                    <span>1</span>
                    <div>
                      <b>{ui('Describe your need', 'İhtiyacınızı yazın')}</b>
                      {ui('Quantity, specs and target price in one form.', 'Miktar, özellikler ve hedef fiyat tek formda.')}
                    </div>
                  </li>
                  <li>
                    <span>2</span>
                    <div>
                      <b>{ui('We match suppliers', 'Tedarikçileri eşleştiririz')}</b>
                      {ui('Shared with verified sellers in your category.', 'Kategorinizdeki doğrulanmış satıcılarla paylaşılır.')}
                    </div>
                  </li>
                  <li>
                    <span>3</span>
                    <div>
                      <b>{ui('Compare & order', 'Karşılaştırın ve sipariş verin')}</b>
                      {ui('Pick the best offer and place your order.', 'En iyi teklifi seçip siparişinizi verin.')}
                    </div>
                  </li>
                </ol>
              </div>

              <div className="ws-rfq-side-card">
                <h3>{ui('Good to use RFQ for', 'RFQ şunlar için ideal')}</h3>
                <ul className="ws-rfq-ticks">
                  <li>{ui('Quantities above the listed tiers', 'Listelenen kademelerin üzerindeki miktarlar')}</li>
                  <li>{ui('Private label & custom printing', 'Özel etiket ve özel baskı')}</li>
                  <li>{ui('Payment terms up to 90 days', '90 güne kadar vade')}</li>
                  <li>{ui('Products not yet in the catalog', 'Katalogda henüz olmayan ürünler')}</li>
                </ul>
              </div>

              <div className="ws-rfq-side-card ws-rfq-side-help">
                <WsIcon name="headset_mic" />
                <div>
                  <b>{ui('Need help writing it?', 'Yazarken yardım mı lazım?')}</b>
                  <Link href="/wholesale#ws-help">{ui('Talk to a B2B advisor →', 'B2B danışmanıyla görüşün →')}</Link>
                </div>
              </div>
            </aside>
          </div>
        )}
      </main>

      <Footer />
    </>
  );
}
