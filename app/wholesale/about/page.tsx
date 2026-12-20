'use client';

import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import WsIcon from '@/components/wholesale/WsIcon';
import { useUi } from '@/components/i18n/UiText';

export default function AboutPage() {
  const ui = useUi();

  const sections = [
    {
      icon: 'inventory_2',
      href: '/wholesale',
      en: 'Wholesale',
      tr: 'Toptan',
      enD: 'Businesses buy in bulk from verified suppliers — by the piece above a minimum order, or as sealed packs with tiered prices.',
      trD: 'İşletmeler doğrulanmış tedarikçilerden toptan alır — minimum siparişin üzerinde adet bazında ya da kademeli fiyatlı kapalı kolilerle.',
    },
    {
      icon: 'storefront',
      href: '/retail',
      en: 'Retail',
      tr: 'Perakende',
      enD: 'Shoppers buy single items from brand stores, with secure checkout, easy returns and a swap service.',
      trD: 'Müşteriler marka mağazalarından tek ürün alır; güvenli ödeme, kolay iade ve takas hizmetiyle.',
    },
    {
      icon: 'sell',
      href: '/social',
      en: 'Social',
      tr: 'Sosyal',
      enD: 'A community feed with posts, reels, live shopping and exchange listings — discover products through people.',
      trD: 'Gönderiler, reels, canlı alışveriş ve takas ilanlarıyla bir topluluk akışı — ürünleri insanlar üzerinden keşfedin.',
    },
  ];

  const steps = [
    { en: 'Find products', tr: 'Ürün bulun', enD: 'Browse categories, search, or filter by price, MOQ and pack type.', trD: 'Kategorilere göz atın, arayın ya da fiyat, MOQ ve koli tipine göre filtreleyin.' },
    { en: 'Choose how to buy', tr: 'Alım şeklini seçin', enD: 'Flexible items are ordered by the piece; fixed packs are added as whole cartons.', trD: 'Esnek ürünler adet bazında, sabit koliler tam koli olarak eklenir.' },
    { en: 'Pay securely', tr: 'Güvenle ödeyin', enD: 'Checkout with 3D Secure card payment. You get an order number by email.', trD: '3D Secure kart ödemesiyle tamamlayın. Sipariş numaranız e-postayla gelir.' },
    { en: 'Track delivery', tr: 'Teslimatı takip edin', enD: 'The supplier prepares and ships your order. Follow it with your order number.', trD: 'Tedarikçi siparişinizi hazırlar ve gönderir. Sipariş numaranızla takip edin.' },
  ];

  const features = [
    { icon: 'tune', en: 'Flexible selection', tr: 'Esnek seçim', enD: 'Mix sizes and colours freely as long as you reach the product’s minimum order quantity (MOQ).', trD: 'Ürünün minimum sipariş miktarına (MOQ) ulaştığınız sürece beden ve renkleri serbestçe karıştırın.' },
    { icon: 'inventory_2', en: 'Fixed packs', tr: 'Sabit koliler', enD: 'Ready-made cartons with a set size breakdown. The more packs you buy, the lower the unit price.', trD: 'Beden dağılımı belli hazır koliler. Ne kadar çok koli alırsanız birim fiyat o kadar düşer.' },
    { icon: 'description', en: 'Request a quote (RFQ)', tr: 'Teklif isteyin (RFQ)', enD: 'Need a custom quantity, payment terms or private label? Describe it once and suppliers quote you.', trD: 'Özel miktar, vade veya özel etiket mi gerekiyor? Bir kez yazın, tedarikçiler teklif versin.' },
    { icon: 'verified_user', en: 'Verified suppliers', tr: 'Doğrulanmış tedarikçiler', enD: 'Every seller is reviewed — tax certificate, trade registry and contact details — before going live.', trD: 'Her satıcı yayına girmeden önce incelenir — vergi levhası, ticaret sicili ve iletişim bilgileri.' },
    { icon: 'payments', en: 'Secure payments', tr: 'Güvenli ödeme', enD: 'Card payments use 3D Secure. Sellers are paid through the platform after the order.', trD: 'Kart ödemeleri 3D Secure kullanır. Satıcılara ödeme sipariş sonrası platform üzerinden yapılır.' },
    { icon: 'local_shipping', en: 'Delivery & returns', tr: 'Teslimat ve iade', enD: 'Shipping and return rules are published on our Delivery and Cancellation & Refund pages.', trD: 'Kargo ve iade kuralları Teslimat ile İptal ve İade sayfalarımızda yayınlanır.' },
  ];

  return (
    <>
      <Navbar />

      <section className="ws-info-hero">
        <div className="wholesale-shell ws-info-hero-inner">
          <nav className="ws-info-crumbs" aria-label="Breadcrumb">
            <Link href="/wholesale">{ui('Home', 'Anasayfa')}</Link>
            <span>/</span>
            <span>{ui('About us', 'Hakkımızda')}</span>
          </nav>
          <span className="ws-info-tag">
            <WsIcon name="info" />
            {ui('About Gedikpaşa', 'Gedikpaşa hakkında')}
          </span>
          <h1>
            {ui('One marketplace for', 'Tek pazaryerinde')} <em>{ui('wholesale, retail & social', 'toptan, perakende ve sosyal')}</em>{' '}
            {ui('trade', 'ticaret')}
          </h1>
          <p>
            {ui(
              'Gedikpaşa brings Istanbul’s historic wholesale district online. Shops and resellers buy directly from verified manufacturers and distributors, brands sell to shoppers, and the community discovers products together.',
              'Gedikpaşa, İstanbul’un köklü toptan ticaret bölgesini dijitale taşıyor. Mağazalar ve bayiler doğrudan doğrulanmış üretici ve distribütörlerden alır, markalar müşterilere satar, topluluk ürünleri birlikte keşfeder.',
            )}
          </p>
        </div>
      </section>

      <main className="wholesale-shell ws-info-main">
        <section className="ws-info-section">
          <header className="ws-info-head">
            <h2>{ui('Three ways to trade', 'Üç ticaret alanı')}</h2>
            <p>{ui('Switch between them anytime from the bar at the top of every page.', 'Her sayfanın üstündeki çubuktan istediğiniz an geçiş yapın.')}</p>
          </header>
          <div className="ws-info-grid ws-info-grid--3">
            {sections.map((s) => (
              <Link key={s.en} href={s.href} className="ws-info-card ws-info-card--link">
                <span className="ws-info-ico">
                  <WsIcon name={s.icon} />
                </span>
                <h3>{ui(s.en, s.tr)}</h3>
                <p>{ui(s.enD, s.trD)}</p>
                <span className="ws-info-go">
                  {ui('Open', 'Aç')} <WsIcon name="arrow" />
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section className="ws-info-section">
          <header className="ws-info-head">
            <h2>{ui('How buying works', 'Satın alma nasıl işler?')}</h2>
            <p>{ui('From finding a product to receiving it.', 'Ürünü bulmaktan teslim almaya kadar.')}</p>
          </header>
          <ol className="ws-info-steps">
            {steps.map((s, i) => (
              <li key={s.en}>
                <span>{i + 1}</span>
                <h3>{ui(s.en, s.tr)}</h3>
                <p>{ui(s.enD, s.trD)}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="ws-info-section">
          <header className="ws-info-head">
            <h2>{ui('What makes it work', 'Neler sunuyoruz?')}</h2>
            <p>{ui('The tools behind every order.', 'Her siparişin arkasındaki araçlar.')}</p>
          </header>
          <div className="ws-info-grid ws-info-grid--3">
            {features.map((f) => (
              <article key={f.en} className="ws-info-card">
                <span className="ws-info-ico ws-info-ico--soft">
                  <WsIcon name={f.icon} />
                </span>
                <h3>{ui(f.en, f.tr)}</h3>
                <p>{ui(f.enD, f.trD)}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="ws-info-cta">
          <div>
            <h2>{ui('Sell on Gedikpaşa', 'Gedikpaşa’da satış yapın')}</h2>
            <p>
              {ui(
                'Manufacturers, wholesalers and brands can open a store for free. Applying takes about 5 minutes.',
                'Üreticiler, toptancılar ve markalar ücretsiz mağaza açabilir. Başvuru yaklaşık 5 dakika sürer.',
              )}
            </p>
          </div>
          <div className="ws-info-cta-actions">
            <Link href="/wholesale/brands/register" className="ws-info-btn ws-info-btn--light">
              {ui('Become a supplier', 'Tedarikçi olun')}
              <WsIcon name="arrow" />
            </Link>
            <Link href="/wholesale/help" className="ws-info-btn ws-info-btn--ghost">
              {ui('Contact us', 'Bize ulaşın')}
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
