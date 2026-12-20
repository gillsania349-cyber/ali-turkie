'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import CategoryMultiSelect from '@/components/ui/CategoryMultiSelect';
import { useCategories } from '@/hooks/useCategories';
import { useUi } from '@/components/i18n/UiText';
import { tokenStorage } from '@/lib/auth';

/**
 * Seller application ("Sell on Gedikpaşa") shared by the wholesale and retail
 * sections. The section decides the API, copy and colour theme; the flow —
 * account gate, existing-application status, 4-step form — is the same.
 */

type Section = 'wholesale' | 'retail';

type BrandApi = {
  registerBrand: (data: unknown, accessToken: string) => Promise<unknown>;
  getMyBrand: (accessToken: string) => Promise<unknown>;
  uploadBrandImage?: (file: File, imageType: 'logo' | 'cover', accessToken: string) => Promise<{ url?: string }>;
};

type FormState = {
  companyName: string;
  taxNumber: string;
  taxOffice: string;
  businessType: string;
  brandName: string;
  displayName: string;
  categories: string[];
  description: string;
  authorizedPerson: string;
  phone: string;
  contactEmail: string;
  country: string;
  website: string;
  logoUrl: string;
  coverImageUrl: string;
};

type ExistingBrand = {
  status?: string;
  displayName?: string;
  rejectionReason?: string | null;
  brandName?: string;
  companyName?: string;
  taxNumber?: string;
  taxOffice?: string;
  businessType?: string;
  description?: string;
  authorizedPerson?: string;
  phone?: string;
  contactEmail?: string;
  website?: string;
  category?: string;
  categoryIds?: string[];
  logoUrl?: string;
  coverImageUrl?: string;
};

const EMPTY: FormState = {
  companyName: '',
  taxNumber: '',
  taxOffice: '',
  businessType: '',
  brandName: '',
  displayName: '',
  categories: [],
  description: '',
  authorizedPerson: '',
  phone: '',
  contactEmail: '',
  country: 'Turkey',
  website: '',
  logoUrl: '',
  coverImageUrl: '',
};

type FieldKey = Exclude<keyof FormState, 'categories'> | 'categories';

export default function SellerApplication({ section, api }: { section: Section; api: BrandApi }) {
  const ui = useUi();
  const isWholesale = section === 'wholesale';
  const registerPath = `/${section}/brands/register`;
  const { categories: categoryOptions } = useCategories(false);

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [existingBrand, setExistingBrand] = useState<ExistingBrand | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [formError, setFormError] = useState('');
  const [step, setStep] = useState(1);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);

  const prefillFromBrand = (brand: ExistingBrand) => {
    setForm((prev) => ({
      ...prev,
      companyName: brand.companyName || prev.companyName,
      taxNumber: brand.taxNumber || prev.taxNumber,
      taxOffice: brand.taxOffice || prev.taxOffice,
      businessType: brand.businessType || prev.businessType,
      brandName: brand.brandName || prev.brandName,
      displayName: brand.displayName || prev.displayName,
      description: brand.description || prev.description,
      authorizedPerson: brand.authorizedPerson || prev.authorizedPerson,
      phone: brand.phone || prev.phone,
      contactEmail: brand.contactEmail || prev.contactEmail,
      website: brand.website || prev.website,
      categories: brand.categoryIds?.length
        ? brand.categoryIds
        : brand.category
          ? [brand.category]
          : prev.categories,
      logoUrl: brand.logoUrl || prev.logoUrl,
      coverImageUrl: brand.coverImageUrl || prev.coverImageUrl,
    }));
  };

  const fetchMyBrand = async () => {
    try {
      const token = tokenStorage.getAccessToken();
      if (!token) return;
      const brand = await api.getMyBrand(token);
      if (brand && typeof brand === 'object' && !('message' in brand)) {
        const next = brand as ExistingBrand;
        setExistingBrand(next);
        if (next.status === 'rejected') prefillFromBrand(next);
      }
    } catch {
      // No brand yet — show the form.
    }
  };

  const uploadAsset = async (file: File, kind: 'logo' | 'cover') => {
    const token = tokenStorage.getAccessToken();
    if (!token || !api.uploadBrandImage) {
      setFormError(ui('Image upload is not available right now.', 'Görsel yükleme şu an kullanılamıyor.'));
      return;
    }
    if (kind === 'logo') setUploadingLogo(true);
    else setUploadingCover(true);
    setFormError('');
    try {
      const response = await api.uploadBrandImage(file, kind, token);
      if (!response?.url) throw new Error(ui('Upload failed. Try another image.', 'Yükleme başarısız. Başka bir görsel deneyin.'));
      setForm((f) => ({
        ...f,
        ...(kind === 'logo' ? { logoUrl: response.url! } : { coverImageUrl: response.url! }),
      }));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : ui('Failed to upload image.', 'Görsel yüklenemedi.'));
    } finally {
      if (kind === 'logo') setUploadingLogo(false);
      else setUploadingCover(false);
    }
  };

  useEffect(() => {
    const checkAuth = () => {
      const auth = tokenStorage.isAuthenticated();
      setIsAuthenticated(auth);
      setAuthLoading(false);
      if (auth) fetchMyBrand();
    };
    checkAuth();
    window.addEventListener('storage', checkAuth);
    window.addEventListener('authChange', checkAuth);
    return () => {
      window.removeEventListener('storage', checkAuth);
      window.removeEventListener('authChange', checkAuth);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const set = <K extends FieldKey>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
    setFormError('');
  };

  const required = ui('This field is required.', 'Bu alan zorunludur.');

  const stepErrors = (n: number): Partial<Record<FieldKey, string>> => {
    const e: Partial<Record<FieldKey, string>> = {};
    if (n === 1) {
      if (!form.companyName.trim()) e.companyName = required;
      if (!/^\d{10,11}$/.test(form.taxNumber)) {
        e.taxNumber = ui('Enter a 10-digit tax number (or 11-digit TCKN).', '10 haneli vergi numarası (veya 11 haneli TCKN) girin.');
      }
    }
    if (n === 2) {
      if (!form.brandName) e.brandName = required;
      if (!form.displayName.trim()) e.displayName = required;
      if (!form.categories.length) e.categories = ui('Choose at least one category.', 'En az bir kategori seçin.');
    }
    if (n === 3) {
      if (!form.authorizedPerson.trim()) e.authorizedPerson = required;
      if (form.phone.replace(/\D/g, '').length < 10) e.phone = ui('Enter a valid phone number.', 'Geçerli bir telefon numarası girin.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contactEmail)) e.contactEmail = ui('Enter a valid email.', 'Geçerli bir e-posta girin.');
    }
    return e;
  };

  const scrollToForm = () => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const goTo = (target: number) => {
    // Moving forward validates every step being left behind.
    for (let n = step; n < target; n += 1) {
      const e = stepErrors(n);
      if (Object.keys(e).length) {
        setErrors(e);
        setStep(n);
        return;
      }
    }
    setErrors({});
    setFormError('');
    setStep(target);
    scrollToForm();
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (step < 4) {
      goTo(step + 1);
      return;
    }
    for (let n = 1; n <= 3; n += 1) {
      const e = stepErrors(n);
      if (Object.keys(e).length) {
        setErrors(e);
        setStep(n);
        return;
      }
    }
    if (!termsAccepted) {
      setFormError(ui('Please accept the agreements to continue.', 'Devam etmek için sözleşmeleri kabul edin.'));
      return;
    }
    setIsSubmitting(true);
    try {
      const token = tokenStorage.getAccessToken();
      if (!token) throw new Error('Authentication required');
      const categoryNames = form.categories
        .map((id) => categoryOptions.find((c) => c.id === id)?.name)
        .filter(Boolean) as string[];
      await api.registerBrand(
        {
          companyName: form.companyName,
          taxNumber: form.taxNumber,
          taxOffice: form.taxOffice,
          businessType: form.businessType,
          brandName: form.brandName,
          displayName: form.displayName,
          description: form.description,
          authorizedPerson: form.authorizedPerson,
          phone: form.phone,
          contactEmail: form.contactEmail,
          country: form.country || 'Turkey',
          website: form.website,
          category: form.categories[0] || null,
          categories: form.categories,
          categoryName: categoryNames.join(', ') || null,
          logoUrl: form.logoUrl || null,
          coverImageUrl: form.coverImageUrl || null,
        },
        token,
      );
      setSuccess(true);
      await fetchMyBrand();
    } catch (err) {
      setFormError(err instanceof Error && err.message ? err.message : 'Failed to submit the application. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const businessTypes = [
    { value: 'wholesaler', label: ui('Wholesaler', 'Toptancı') },
    { value: 'retailer', label: ui('Retailer', 'Perakendeci') },
  ];

  const formSteps = [
    { en: 'Company', tr: 'Şirket' },
    { en: 'Store', tr: 'Mağaza' },
    { en: 'Contact', tr: 'İletişim' },
    { en: 'Review', tr: 'Onay' },
  ];

  const benefits = isWholesale
    ? [
        { icon: 'store', en: 'Reach business buyers', tr: 'Kurumsal alıcılara ulaşın', enD: 'Shops and resellers browse the wholesale catalog every day — no extra ad spend.', trD: 'Mağazalar ve bayiler toptan kataloğa her gün göz atar — ek reklam bütçesi gerekmez.' },
        { icon: 'card', en: 'Secure payments', tr: 'Güvenli ödeme', enD: 'Card payments run through 3D Secure; payouts land in your account.', trD: 'Kart ödemeleri 3D Secure ile alınır; ödemeler hesabınıza aktarılır.' },
        { icon: 'sliders', en: 'Flexible or fixed pack', tr: 'Esnek veya sabit koli', enD: 'Let buyers mix sizes to an MOQ, or sell ready packs with tiered prices.', trD: 'Alıcılar bedenleri MOQ’ya kadar karıştırsın ya da kademeli fiyatlı hazır koli satın.' },
        { icon: 'chart', en: 'One seller panel', tr: 'Tek satıcı paneli', enD: 'Products, orders, payouts and analytics in a single dashboard.', trD: 'Ürünler, siparişler, ödemeler ve analizler tek panelde.' },
        { icon: 'doc', en: 'RFQ requests', tr: 'RFQ talepleri', enD: 'Receive custom-quantity and private-label requests from buyers.', trD: 'Alıcılardan özel miktar ve özel etiket taleplerini alın.' },
        { icon: 'shield', en: 'Verified badge', tr: 'Doğrulanmış rozeti', enD: 'Approved stores show a verified badge buyers look for.', trD: 'Onaylanan mağazalar alıcıların aradığı doğrulanmış rozetini taşır.' },
      ]
    : [
        { icon: 'store', en: 'Your own brand store', tr: 'Kendi marka mağazanız', enD: 'A storefront with your logo, cover and full product catalog.', trD: 'Logonuz, kapak görseliniz ve tüm kataloğunuzla bir vitrin.' },
        { icon: 'card', en: 'Secure checkout', tr: 'Güvenli ödeme', enD: 'Shoppers pay with 3D Secure cards; payouts land in your account.', trD: 'Müşteriler 3D Secure kartla öder; ödemeler hesabınıza aktarılır.' },
        { icon: 'bag', en: 'Sell single pieces', tr: 'Tek ürün satın', enD: 'Reach end customers directly — no minimum order quantities.', trD: 'Son tüketiciye doğrudan ulaşın — minimum sipariş yok.' },
        { icon: 'chart', en: 'One seller panel', tr: 'Tek satıcı paneli', enD: 'Products, orders, payouts and analytics in one place.', trD: 'Ürünler, siparişler, ödemeler ve analizler tek yerde.' },
        { icon: 'sliders', en: 'Campaigns & coupons', tr: 'Kampanya ve kupon', enD: 'Run deals and discount codes to bring shoppers back.', trD: 'Müşterileri geri getirmek için indirim ve kupon kampanyaları yapın.' },
        { icon: 'shield', en: 'Verified badge', tr: 'Doğrulanmış rozeti', enD: 'Approved brands earn the trust badge shoppers look for.', trD: 'Onaylanan markalar müşterilerin aradığı güven rozetini alır.' },
      ];

  const howSteps = [
    { en: 'Apply', tr: 'Başvurun', enD: 'Company, store and contact details — about 5 minutes.', trD: 'Şirket, mağaza ve iletişim bilgileri — yaklaşık 5 dakika.' },
    { en: 'Verification', tr: 'Doğrulama', enD: 'We check your tax and trade registry details.', trD: 'Vergi ve ticaret sicil bilgilerinizi kontrol ederiz.' },
    { en: 'Add products', tr: 'Ürün ekleyin', enD: isWholesale ? 'Upload your catalog, packs and tiered prices.' : 'Upload your products, photos and prices.', trD: isWholesale ? 'Kataloğunuzu, kolilerinizi ve kademeli fiyatları yükleyin.' : 'Ürünlerinizi, fotoğraflarınızı ve fiyatlarınızı yükleyin.' },
    { en: 'Start selling', tr: 'Satışa başlayın', enD: 'Your store goes live and orders come in.', trD: 'Mağazanız yayına girer, siparişler gelir.' },
  ];

  const documents = [
    { en: 'Tax certificate', tr: 'Vergi levhası', enD: 'Current, issued in the company name.', trD: 'Güncel, şirket adına düzenlenmiş.' },
    { en: 'Trade registry gazette', tr: 'Ticaret sicil gazetesi', enD: 'Incorporation or current activity certificate.', trD: 'Kuruluş veya güncel faaliyet belgesi.' },
    { en: 'Signature circular', tr: 'İmza sirküleri', enD: 'Authorised signatory information.', trD: 'Yetkili imza bilgileri.' },
    { en: 'Quality / conformity certificates', tr: 'Kalite / uygunluk belgeleri', enD: 'Depends on category (e.g. ISO 22000 for food).', trD: 'Kategoriye göre değişir (örn. gıda için ISO 22000).' },
  ];

  const field = (
    key: FieldKey,
    label: string,
    control: ReactNode,
    opts: { optional?: boolean; hint?: string; wide?: boolean } = {},
  ) => (
    <div className={`sp-field${opts.wide ? ' is-wide' : ''}${errors[key] ? ' has-error' : ''}`}>
      <label htmlFor={`sp-${key}`}>
        {label}
        {opts.optional ? <small>{ui('optional', 'isteğe bağlı')}</small> : <i aria-hidden="true">*</i>}
      </label>
      {control}
      {errors[key] ? <p className="sp-err">{errors[key]}</p> : opts.hint ? <p className="sp-hint">{opts.hint}</p> : null}
    </div>
  );

  const input = (key: FieldKey, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <input id={`sp-${key}`} value={form[key]} onChange={(e) => set(key, e.target.value)} {...props} />
  );

  const statusView = (brand: ExistingBrand) => {
    const approved = brand.status === 'approved';
    return (
      <div className="sp-state">
        <div className={`sp-state-ico ${approved ? 'is-ok' : 'is-wait'}`}>
          <Icon name={approved ? 'check' : 'clock'} />
        </div>
        <h3>{approved ? ui('Your store is approved', 'Mağazanız onaylandı') : ui('Application under review', 'Başvurunuz inceleniyor')}</h3>
        <p>
          {approved
            ? ui(`“${brand.displayName}” is live on Gedikpaşa.`, `“${brand.displayName}” Gedikpaşa’da yayında.`)
            : ui(
                `We are reviewing “${brand.displayName}”. You cannot submit another application until a decision is made. Check status anytime in Profile → Applications.`,
                `“${brand.displayName}” başvurusunu inceliyoruz. Karar çıkana kadar yeni başvuru gönderemezsiniz. Durumu Profil → Başvurular’dan takip edebilirsiniz.`,
              )}
        </p>
        <span className={`sp-badge ${approved ? 'is-ok' : 'is-wait'}`}>
          {approved ? ui('Approved', 'Onaylandı') : ui('Pending review', 'İnceleme bekliyor')}
        </span>
        <div className="sp-state-actions">
          {approved ? (
            <Link href={`/${section}/dashboard`} className="sp-btn">
              {ui('Open seller panel', 'Satıcı paneline git')}
              <Icon name="arrow" />
            </Link>
          ) : (
            <Link href="/wholesale/account?tab=applications" className="sp-btn">
              {ui('View in profile', 'Profilde gör')}
              <Icon name="arrow" />
            </Link>
          )}
          <Link href={`/${section}`} className="sp-btn sp-btn--ghost">
            {ui('Back to marketplace', 'Pazaryerine dön')}
          </Link>
        </div>
      </div>
    );
  };

  const renderCard = () => {
    if (authLoading) {
      return (
        <div className="sp-loading" aria-busy="true">
          <span className="sp-skel" style={{ width: '60%' }} />
          <span className="sp-skel" />
          <span className="sp-skel" />
          <span className="sp-skel" style={{ width: '80%' }} />
        </div>
      );
    }

    if (!isAuthenticated) {
      return (
        <div className="sp-state">
          <div className="sp-state-ico is-wait">
            <Icon name="user" />
          </div>
          <h3>{ui('Create an account to apply', 'Başvurmak için hesap oluşturun')}</h3>
          <p>
            {ui(
              'The seller application is linked to your Gedikpaşa account. Sign up — we email a 6-digit code and you are signed in right away.',
              'Satıcı başvurusu Gedikpaşa hesabınıza bağlıdır. Kayıt olun — 6 haneli bir kod e-postalarız ve hemen giriş yaparsınız.',
            )}
          </p>
          <div className="sp-state-actions">
            <Link href={`/auth/signup?redirect=${registerPath}`} className="sp-btn">
              {ui('Create an account', 'Hesap oluştur')}
              <Icon name="arrow" />
            </Link>
            <Link href={`/auth/login?redirect=${registerPath}`} className="sp-btn sp-btn--ghost">
              {ui('I already have an account', 'Zaten hesabım var')}
            </Link>
          </div>
        </div>
      );
    }

    if (existingBrand && existingBrand.status !== 'rejected') return statusView(existingBrand);

    if (success) {
      return (
        <div className="sp-state">
          <div className="sp-state-ico is-ok">
            <Icon name="check" />
          </div>
          <h3>{ui('Application submitted!', 'Başvurunuz alındı!')}</h3>
          <p>
            {ui(
              'Our team will verify your details and email you once your store is approved. Have the documents listed here ready.',
              'Ekibimiz bilgilerinizi doğrulayıp mağazanız onaylandığında size e-posta gönderecek. Burada listelenen belgeleri hazır bulundurun.',
            )}
          </p>
          <div className="sp-state-actions">
            <Link href={`/${section}`} className="sp-btn">
              {ui('Back to marketplace', 'Pazaryerine dön')}
              <Icon name="arrow" />
            </Link>
          </div>
        </div>
      );
    }

    const rejected = existingBrand?.status === 'rejected' ? existingBrand : null;

    return (
      <form onSubmit={handleSubmit} noValidate>
        <ol className="sp-progress">
          {formSteps.map((s, index) => {
            const n = index + 1;
            return (
              <li key={s.en} className={n < step ? 'done' : n === step ? 'on' : ''}>
                <button type="button" onClick={() => n < step && setStep(n)} disabled={n >= step}>
                  <span>{n < step ? '✓' : n}</span>
                  <em>{ui(s.en, s.tr)}</em>
                </button>
              </li>
            );
          })}
        </ol>

        {rejected ? (
          <div className="sp-alert sp-alert--warn">
            <b>{ui('Previous application was not approved', 'Önceki başvuru onaylanmadı')}</b>
            <p>
              {ui(
                `Your application for “${rejected.displayName}” was rejected. Update your details below and apply again.`,
                `“${rejected.displayName}” başvurunuz reddedildi. Bilgilerinizi güncelleyip tekrar başvurun.`,
              )}
            </p>
            {rejected.rejectionReason ? (
              <p className="mt-2">
                <b>{ui('Reason', 'Gerekçe')}:</b> {rejected.rejectionReason}
              </p>
            ) : null}
          </div>
        ) : null}
        {formError ? <div className="sp-alert">{formError}</div> : null}

        {step === 1 ? (
          <div className="sp-step-block">
            <h3 className="sp-step-heading">
              {ui('Legal details of the company that will issue invoices', 'Fatura kesecek şirketin yasal bilgileri')}
            </h3>
            <div className="sp-fields">
            {field(
              'companyName',
              ui('Company name', 'Firma unvanı'),
              input('companyName', { placeholder: ui('e.g. Gedikpaşa Leather Inc.', 'örn. Gedikpaşa Deri A.Ş.'), autoComplete: 'organization' }),
              { wide: true },
            )}
            {field(
              'taxNumber',
              ui('Tax number', 'Vergi numarası'),
              <input
                id="sp-taxNumber"
                inputMode="numeric"
                maxLength={11}
                value={form.taxNumber}
                onChange={(e) => set('taxNumber', e.target.value.replace(/\D/g, '').slice(0, 11))}
                placeholder="1234567890"
              />,
              { hint: ui('10-digit VKN, or 11-digit TCKN for sole proprietors.', '10 haneli VKN veya şahıs şirketleri için 11 haneli TCKN.') },
            )}
            {field('taxOffice', ui('Tax office', 'Vergi dairesi'), input('taxOffice', { placeholder: ui('e.g. Beyazıt', 'örn. Beyazıt') }), {
              optional: true,
            })}
            <div className="sp-field is-wide">
              <label>
                {ui('What best describes you?', 'Sizi en iyi ne tanımlar?')}
                <small>{ui('optional', 'isteğe bağlı')}</small>
              </label>
              <div className="sp-chips" role="radiogroup">
                {businessTypes.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    role="radio"
                    aria-checked={form.businessType === t.value}
                    className={form.businessType === t.value ? 'on' : ''}
                    onClick={() => set('businessType', form.businessType === t.value ? '' : t.value)}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
            </div>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="sp-step-block">
            <h3 className="sp-step-heading">
              {ui('How buyers will find and see your store', 'Alıcıların mağazanızı nasıl bulup göreceği')}
            </h3>
            <div className="sp-fields">
              <div className={`sp-field sp-field--handle${errors.brandName ? ' has-error' : ''}`}>
                <label htmlFor="sp-brandName">
                  {ui('Store handle', 'Mağaza kullanıcı adı')}
                  <i aria-hidden="true">*</i>
                </label>
                <div className="sp-handle">
                  <span>gedikpasa.com/</span>
                  <input
                    id="sp-brandName"
                    value={form.brandName}
                    onChange={(e) => set('brandName', e.target.value.replace(/[^a-z0-9-]/gi, '').toLowerCase())}
                    placeholder="yourbrand"
                    autoComplete="off"
                    spellCheck={false}
                  />
                </div>
                {errors.brandName ? (
                  <p className="sp-err">{errors.brandName}</p>
                ) : (
                  <p className="sp-hint">{ui('Lowercase letters, numbers and dashes.', 'Küçük harf, rakam ve tire.')}</p>
                )}
              </div>
              {field(
                'displayName',
                ui('Display name', 'Görünen ad'),
                input('displayName', { placeholder: ui('e.g. Gedikpaşa Leather', 'örn. Gedikpaşa Deri') }),
                { hint: ui('Shown on your store and products.', 'Mağazanızda ve ürünlerinizde görünür.') },
              )}
              <div className={`sp-field is-wide${errors.categories ? ' has-error' : ''}`}>
                <label>
                  {ui('Categories', 'Kategoriler')}
                  <i aria-hidden="true">*</i>
                </label>
                <CategoryMultiSelect
                  value={form.categories}
                  onChange={(categories) => {
                    setForm((f) => ({ ...f, categories }));
                    setErrors((prev) => {
                      const next = { ...prev };
                      delete next.categories;
                      return next;
                    });
                  }}
                  placeholder={ui('Select one or more categories', 'Bir veya daha fazla kategori seçin')}
                />
                {errors.categories ? <p className="sp-err">{errors.categories}</p> : null}
              </div>
              <div className="sp-field is-wide">
                <label>
                  {ui('Brand visuals', 'Marka görselleri')}
                  <small>{ui('optional', 'isteğe bağlı')}</small>
                </label>
                <p className="sp-hint" style={{ marginBottom: '0.65rem' }}>
                  {ui(
                    'Upload a logo and store banner so admins can review your brand identity.',
                    'Yöneticilerin markanızı inceleyebilmesi için logo ve mağaza afişi yükleyin.',
                  )}
                </p>
                <div className="sp-media-grid">
                  <div className="sp-media-card">
                    <span className="sp-media-label">{ui('Logo', 'Logo')}</span>
                    <div className="sp-media-preview is-logo">
                      {form.logoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={form.logoUrl} alt="" />
                      ) : (
                        <span>{ui('No logo yet', 'Henüz logo yok')}</span>
                      )}
                    </div>
                    <label className="sp-media-btn">
                      <input
                        type="file"
                        accept="image/*"
                        hidden
                        disabled={uploadingLogo || !api.uploadBrandImage}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (file) void uploadAsset(file, 'logo');
                        }}
                      />
                      {uploadingLogo
                        ? ui('Uploading...', 'Yükleniyor...')
                        : form.logoUrl
                          ? ui('Change logo', 'Logoyu değiştir')
                          : ui('Upload logo', 'Logo yükle')}
                    </label>
                  </div>
                  <div className="sp-media-card">
                    <span className="sp-media-label">{ui('Store banner', 'Mağaza afişi')}</span>
                    <div className="sp-media-preview is-cover">
                      {form.coverImageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={form.coverImageUrl} alt="" />
                      ) : (
                        <span>{ui('No banner yet', 'Henüz afiş yok')}</span>
                      )}
                    </div>
                    <label className="sp-media-btn">
                      <input
                        type="file"
                        accept="image/*"
                        hidden
                        disabled={uploadingCover || !api.uploadBrandImage}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (file) void uploadAsset(file, 'cover');
                        }}
                      />
                      {uploadingCover
                        ? ui('Uploading...', 'Yükleniyor...')
                        : form.coverImageUrl
                          ? ui('Change banner', 'Afişi değiştir')
                          : ui('Upload banner', 'Afiş yükle')}
                    </label>
                  </div>
                </div>
              </div>
              {field(
                'description',
                ui('About your business', 'İşletmeniz hakkında'),
                <textarea
                  id="sp-description"
                  rows={4}
                  maxLength={600}
                  value={form.description}
                  onChange={(e) => set('description', e.target.value)}
                  placeholder={ui(
                    'What do you sell, since when, and what makes you different?',
                    'Ne satıyorsunuz, ne zamandan beri ve sizi farklı kılan ne?',
                  )}
                />,
                { optional: true, wide: true },
              )}
            </div>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="sp-step-block">
            <h3 className="sp-step-heading">
              {ui('Who we contact about your application', 'Başvurunuzla ilgili kiminle iletişime geçeceğimiz')}
            </h3>
            <div className="sp-fields">
              {field(
                'authorizedPerson',
                ui('Authorised person', 'Yetkili kişi'),
                input('authorizedPerson', { placeholder: ui('Full name', 'Ad soyad'), autoComplete: 'name' }),
              )}
              {field(
                'phone',
                ui('Phone', 'Telefon'),
                input('phone', { type: 'tel', placeholder: '05XX XXX XX XX', autoComplete: 'tel', inputMode: 'tel' }),
              )}
              {field(
                'contactEmail',
                ui('Email', 'E-posta'),
                input('contactEmail', { type: 'email', placeholder: 'sales@company.com', autoComplete: 'email' }),
              )}
              {field('website', ui('Website', 'Web sitesi'), input('website', { type: 'url', placeholder: 'https://yourbrand.com', autoComplete: 'url' }), {
                optional: true,
                wide: true,
              })}
            </div>
          </div>
        ) : null}

        {step === 4 ? (
          <div>
            {[
              {
                title: ui('Company', 'Şirket'),
                n: 1,
                rows: [
                  [ui('Company name', 'Firma unvanı'), form.companyName],
                  [ui('Tax number', 'Vergi numarası'), form.taxNumber],
                  [ui('Tax office', 'Vergi dairesi'), form.taxOffice || '—'],
                  [ui('Business type', 'İşletme türü'), businessTypes.find((t) => t.value === form.businessType)?.label || '—'],
                ],
              },
              {
                title: ui('Store', 'Mağaza'),
                n: 2,
                rows: [
                  [ui('Store handle', 'Mağaza kullanıcı adı'), `gedikpasa.com/${form.brandName}`],
                  [ui('Display name', 'Görünen ad'), form.displayName],
                  [
                    ui('Categories', 'Kategoriler'),
                    form.categories
                      .map((id) => categoryOptions.find((c) => c.id === id)?.name)
                      .filter(Boolean)
                      .join(', ') || '—',
                  ],
                  [ui('Logo', 'Logo'), form.logoUrl ? ui('Uploaded', 'Yüklendi') : '—'],
                  [ui('Banner', 'Afiş'), form.coverImageUrl ? ui('Uploaded', 'Yüklendi') : '—'],
                  ...(form.description
                    ? ([[ui('About', 'Hakkında'), form.description]] as [string, string][])
                    : []),
                ],
              },
              {
                title: ui('Contact', 'İletişim'),
                n: 3,
                rows: [
                  [ui('Authorised person', 'Yetkili kişi'), form.authorizedPerson],
                  [ui('Phone', 'Telefon'), form.phone],
                  [ui('Email', 'E-posta'), form.contactEmail],
                  [ui('Website', 'Web sitesi'), form.website || '—'],
                ],
              },
            ].map((group) => (
              <div key={group.title} className="sp-review">
                <div className="sp-review-head">
                  <b>{group.title}</b>
                  <button type="button" className="sp-edit-btn" onClick={() => setStep(group.n)}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                    </svg>
                    {ui('Edit', 'Düzenle')}
                  </button>
                </div>
                <dl>
                  {group.rows.map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
            <label className="sp-check">
              <input
                type="checkbox"
                checked={termsAccepted}
                onChange={(e) => {
                  setTermsAccepted(e.target.checked);
                  setFormError('');
                }}
              />
              <span>
                {ui('I confirm the details are correct and agree to the', 'Bilgilerin doğru olduğunu onaylıyor ve şunları kabul ediyorum:')}{' '}
                <Link href="/legal/seller-agreement">{ui('Seller Agreement', 'Satıcı Sözleşmesi')}</Link>,{' '}
                <Link href="/legal/terms">{ui('Terms of Use', 'Kullanım Koşulları')}</Link> {ui('and', 've')}{' '}
                <Link href="/legal/kvkk">{ui('KVKK notice', 'KVKK Aydınlatma Metni')}</Link>.
              </span>
            </label>
          </div>
        ) : null}

        <div className="sp-nav">
          {step > 1 ? (
            <button type="button" className="sp-btn sp-btn--ghost" onClick={() => setStep((s) => s - 1)}>
              {ui('Back', 'Geri')}
            </button>
          ) : (
            <span className="sp-nav-note">{ui(`Step ${step} of 4`, `Adım ${step} / 4`)}</span>
          )}
          <button type="submit" className="sp-btn" disabled={isSubmitting || (step === 4 && !termsAccepted)}>
            {isSubmitting ? <span className="sp-spinner" aria-hidden="true" /> : null}
            {step < 4 ? ui('Continue', 'Devam et') : isSubmitting ? ui('Submitting...', 'Gönderiliyor...') : ui('Submit application', 'Başvuruyu gönder')}
            {!isSubmitting ? <Icon name="arrow" /> : null}
          </button>
        </div>
      </form>
    );
  };

  return (
    <div className={`sp-root sp--${section}`}>
      <section className="sp-hero">
        <div className="sp-shell sp-hero-inner">
          <div>
            <span className="sp-tag">
              <Icon name="store" />
              {isWholesale ? ui('Sell wholesale on Gedikpaşa', 'Gedikpaşa’da toptan satış') : ui('Sell retail on Gedikpaşa', 'Gedikpaşa’da perakende satış')}
            </span>
            <h1>
              {isWholesale ? (
                <>
                  {ui('Open your store to', 'Mağazanızı')} <em>{ui('business buyers', 'kurumsal alıcılara')}</em> {ui('across Türkiye', 'açın')}
                </>
              ) : (
                <>
                  {ui('Bring your brand to', 'Markanızı')} <em>{ui('shoppers', 'müşterilerle')}</em> {ui('everywhere', 'buluşturun')}
                </>
              )}
            </h1>
            <p>
              {isWholesale
                ? ui(
                    'Sell with flexible MOQs or fixed packs, tiered pricing and secure payments. Applying is free and takes about 5 minutes.',
                    'Esnek MOQ veya sabit koli, kademeli fiyat ve güvenli ödemeyle satış yapın. Başvuru ücretsizdir ve yaklaşık 5 dakika sürer.',
                  )
                : ui(
                    'Open a brand store, sell single pieces to end customers and get paid securely. Applying is free and takes about 5 minutes.',
                    'Bir marka mağazası açın, son tüketiciye tek ürün satın ve ödemenizi güvenle alın. Başvuru ücretsizdir ve yaklaşık 5 dakika sürer.',
                  )}
            </p>
            <div className="sp-hero-cta">
              <button type="button" className="sp-btn sp-btn--light" onClick={scrollToForm}>
                {ui('Apply now', 'Hemen başvur')}
                <Icon name="arrow" />
              </button>
              <a href="#sp-how" className="sp-link">
                {ui('How it works', 'Nasıl çalışır?')}
              </a>
            </div>
          </div>
          <ul className="sp-facts">
            <li>
              <b>₺0</b>
              <span>{ui('Application fee', 'Başvuru ücreti')}</span>
            </li>
            <li>
              <b>~5 {ui('min', 'dk')}</b>
              <span>{ui('To apply', 'Başvuru süresi')}</span>
            </li>
            <li>
              <b>4</b>
              <span>{ui('Short steps', 'Kısa adım')}</span>
            </li>
          </ul>
        </div>
      </section>

      <div className="sp-shell sp-main">
        <section className="sp-apply" ref={formRef}>
          <aside className="sp-apply-side">
            <h2>{ui('Application form', 'Başvuru formu')}</h2>
            <p>
              {ui('Fill in four short steps. Our team contacts you after reviewing your details.', 'Dört kısa adımı doldurun. Bilgilerinizi inceledikten sonra ekibimiz sizinle iletişime geçer.')}
            </p>
            <h3>{ui('Documents for verification', 'Doğrulama için belgeler')}</h3>
            <ul>
              {documents.map((d) => (
                <li key={d.en}>
                  <span>✓</span>
                  <div>
                    <b>{ui(d.en, d.tr)}</b>
                    {ui(d.enD, d.trD)}
                  </div>
                </li>
              ))}
            </ul>
            <p className="sp-side-note">
              {ui('No uploads now — we will request them during verification.', 'Şimdi yükleme yok — doğrulama sırasında talep edeceğiz.')}
            </p>
          </aside>
          <div className="sp-card">{renderCard()}</div>
        </section>

        <section className="sp-section">
          <header className="sp-head">
            <h2>{ui('Why sell on Gedikpaşa?', 'Neden Gedikpaşa?')}</h2>
            <p>{ui("Türkiye's trading tradition, brought online.", 'Türkiye’nin ticaret geleneği, dijitalde.')}</p>
          </header>
          <div className="sp-benefits">
            {benefits.map((b) => (
              <article key={b.en}>
                <span>
                  <Icon name={b.icon} />
                </span>
                <h3>{ui(b.en, b.tr)}</h3>
                <p>{ui(b.enD, b.trD)}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="sp-section" id="sp-how">
          <header className="sp-head">
            <h2>{ui('How it works', 'Nasıl çalışır?')}</h2>
            <p>{ui('Four simple steps from application to first sale.', 'Başvurudan ilk satışa dört basit adım.')}</p>
          </header>
          <ol className="sp-steps">
            {howSteps.map((s, i) => (
              <li key={s.en}>
                <span>{i + 1}</span>
                <h3>{ui(s.en, s.tr)}</h3>
                <p>{ui(s.enD, s.trD)}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}

function Icon({ name }: { name: string }) {
  const p = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };
  switch (name) {
    case 'arrow':
      return <svg {...p}><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
    case 'check':
      return <svg {...p}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>;
    case 'clock':
      return <svg {...p}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>;
    case 'user':
      return <svg {...p}><circle cx="12" cy="8" r="4" /><path d="M4 20a8 8 0 0 1 16 0" /></svg>;
    case 'card':
      return <svg {...p}><rect x="3" y="5.5" width="18" height="13" rx="2.5" /><path d="M3 10h18M7 15h3" /></svg>;
    case 'sliders':
      return <svg {...p}><path d="M4 7h16M4 12h16M4 17h16" /><circle cx="8" cy="7" r="2" fill="currentColor" /><circle cx="15" cy="12" r="2" fill="currentColor" /><circle cx="10" cy="17" r="2" fill="currentColor" /></svg>;
    case 'chart':
      return <svg {...p}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg>;
    case 'doc':
      return <svg {...p}><path d="M7 3h7l5 5v13H7z" /><path d="M14 3v5h5M10 13h6M10 17h6" /></svg>;
    case 'shield':
      return <svg {...p}><path d="M12 3 5 6v5.5c0 4.3 3 8 7 9.5 4-1.5 7-5.2 7-9.5V6l-7-3Z" /><path d="m9 12 2 2 4-4" /></svg>;
    case 'bag':
      return <svg {...p}><path d="M5 8h14l-1 12H6L5 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>;
    default:
      return <svg {...p}><path d="M4 10h16v10H4z" /><path d="M3 10 5 4h14l2 6M9 20v-5h6v5" /></svg>;
  }
}
