'use client';

import Link from 'next/link';
import { UiText } from '@/components/i18n/UiText';
import { useEffect, useMemo, useState } from 'react';
import {
  CAMPAIGN_END,
  CAMPAIGN_MAX_OFF,
  type DemoProduct,
} from '@/lib/retail/occasions';
import { fetchApprovedRetailBrands } from '@/lib/retail/map-api-product';
import { formatTry, productImage } from '@/lib/retail/occasions';
import { useRetailCatalog } from '@/lib/retail/use-catalog';
import SizeFinderModal from '@/components/retail/SizeFinderModal';
import DemoProductCard from '@/components/retail/DemoProductCard';
import RetailFeaturedStrip from '@/components/retail/RetailFeaturedStrip';

const CAT_TILES = [
  { label: 'Sneakers', href: '/retail/products?search=sneaker', img: 'https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?w=200&q=80&auto=format&fit=crop' },
  { label: 'Sports & Running', href: '/retail/products?search=running', img: 'https://images.unsplash.com/photo-1562183241-b937e95585b6?w=200&q=80&auto=format&fit=crop' },
  { label: 'Casual', href: '/retail/products?search=casual', img: 'https://images.unsplash.com/photo-1784236404723-bc958ead7dd5?w=200&q=80&auto=format&fit=crop' },
  { label: 'Classic & Formal', href: '/retail/products?search=oxford', img: 'https://images.unsplash.com/photo-1552422554-0d5af0c79fc6?w=200&q=80&auto=format&fit=crop' },
  { label: 'Loafers & Flats', href: '/retail/products?search=loafer', img: 'https://images.unsplash.com/photo-1775297832774-9eb647970c68?w=200&q=80&auto=format&fit=crop' },
  { label: 'Heels', href: '/retail/products?search=heel', img: 'https://images.unsplash.com/photo-1535043934128-cf0b28d52f95?w=200&q=80&auto=format&fit=crop' },
  { label: 'Boots', href: '/retail/products?search=boot', img: 'https://images.unsplash.com/photo-1534233650908-b471f2350922?w=200&q=80&auto=format&fit=crop' },
  { label: 'Tall Boots', href: '/retail/products?search=boot', img: 'https://images.unsplash.com/photo-1763661300203-aa3e2702f510?w=200&q=80&auto=format&fit=crop' },
  { label: 'Outdoor & Hiking', href: '/retail/products?search=outdoor', img: 'https://images.unsplash.com/photo-1600100315778-850119b19220?w=200&q=80&auto=format&fit=crop' },
  { label: 'Sandals', href: '/retail/products?search=sandal', img: 'https://images.unsplash.com/photo-1596523027665-9da35ced2388?w=200&q=80&auto=format&fit=crop' },
  { label: 'Slippers & Slides', href: '/retail/products?search=slide', img: 'https://images.unsplash.com/photo-1603487742131-4160ec999306?w=200&q=80&auto=format&fit=crop' },
  { label: 'Beauty', href: '/retail/products?search=beauty', img: 'https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=200&q=80&auto=format&fit=crop', big: true },
  { label: 'Clothing', href: '/retail/products?search=clothing', img: 'https://images.unsplash.com/photo-1581655353564-df123a1eb820?w=200&q=80&auto=format&fit=crop', big: true },
];

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

type HomeReview = { id: string; rating: number; comment: string; author: string; product: { name: string; slug: string } };
type HomeBrand = { id: string; name: string; blurb: string; href: string; mark: string; meta: string };

function useCampaignCountdown() {
  const [label, setLabel] = useState('--');
  const [endLabel, setEndLabel] = useState('');
  const [alive, setAlive] = useState(true);

  useEffect(() => {
    const tick = () => {
      const end = new Date(CAMPAIGN_END);
      const ms = end.getTime() - Date.now();
      setEndLabel(
        end.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }),
      );
      if (ms <= 0) {
        setAlive(false);
        setLabel('');
        return;
      }
      const d = Math.floor(ms / 864e5);
      const h = Math.floor((ms % 864e5) / 36e5);
      const m = Math.floor((ms % 36e5) / 6e4);
      setLabel(d > 0 ? `${d} ${d === 1 ? 'day' : 'days'} ${h} h` : `${h} h ${m} min`);
      setAlive(true);
    };
    tick();
    const id = setInterval(tick, 60000);
    return () => clearInterval(id);
  }, []);

  return { label, endLabel, alive };
}

export default function RetailHomePage() {
  const { products: catalog } = useRetailCatalog();
  const [brands, setBrands] = useState<HomeBrand[]>([]);
  const [reviews, setReviews] = useState<HomeReview[]>([]);
  const [newGender, setNewGender] = useState<'all' | 'kadin' | 'erkek' | 'cocuk'>('all');
  const [copied, setCopied] = useState(false);
  const [sizeFinderOpen, setSizeFinderOpen] = useState(false);
  const campaign = useCampaignCountdown();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [apiBrands, latest] = await Promise.all([
        fetchApprovedRetailBrands(),
        fetch(`${API_URL}/retail/reviews/latest?limit=6`)
          .then((r) => (r.ok ? r.json() : { reviews: [] }))
          .catch(() => ({ reviews: [] })),
      ]);
      if (cancelled) return;
      setBrands(apiBrands);
      setReviews(latest.reviews || []);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Hero collage: the shop's four best sellers that have a photo.
  const collage = useMemo(
    () =>
      catalog
        .filter((p) => p.colors?.[0]?.imgs?.[0])
        .slice()
        .sort((a, b) => b.sold - a.sold || b.rating - a.rating)
        .slice(0, 4),
    [catalog],
  );

  const deals = useMemo(
    () => catalog.filter((p) => p.old && p.old > p.price).sort((a, b) => b.sold - a.sold).slice(0, 6),
    [catalog],
  );

  const newest = useMemo(
    () =>
      catalog
        .filter((p) => {
          const g = (p as DemoProduct & { gender?: string }).gender;
          if (newGender === 'all') return true;
          if (newGender === 'cocuk') return g === 'cocuk';
          return !g || g === newGender || g === 'unisex';
        })
        .sort((a, b) => Number(!!b.isNew) - Number(!!a.isNew) || b.sold - a.sold || b.price - a.price)
        .slice(0, 6),
    [catalog, newGender],
  );

  const best = useMemo(
    () => catalog.filter((p) => p.cat === 'ayakkabi').sort((a, b) => b.sold - a.sold).slice(0, 6),
    [catalog],
  );

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText('HOSGELDIN100');
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <main className="gp-page gp-home">
      <section className="hero2">
        <div>
          <div className="eyebrow">Gedikpaşa · From wholesale to retail</div>
          <h1>
            Nine-tenths of earnings are in trade.
            <br />
            Now it&apos;s <em>your turn</em>.
          </h1>
          <p>
            <UiText
              en="Buy wholesale from Gedikpaşa's makers in one click, sell retail. Original shoes, beauty and clothing — delivered in 2–4 business days."
              tr="Gedikpaşa üreticilerinden tek tıkla toptan alın, perakende satın. Orijinal ayakkabı, güzellik ve giyim — 2–4 iş gününde teslim."
            />
          </p>
          <div className="hero-cta">
            <Link className="hbtn" href="/retail/products?search=shoe">
              Shop shoes
            </Link>
            <Link className="txt" href="/retail/brands/register">
              Start selling →
            </Link>
          </div>
          <div className="hero-usps">
            <span>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 6h11v10h-11z"/><path d="M13.5 9.5h4l3 3.5v3h-7"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>
              Free shipping over ₺500
            </span>
            <span>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h11a5 5 0 0 1 0 10H9"/><path d="M8 5 4 9l4 4"/></svg>
              14-day free returns
            </span>
            <span>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 5 6v5.5c0 4.3 2.9 7.9 7 9.5 4.1-1.6 7-5.2 7-9.5V6z"/><path d="m9 12 2 2 4-4"/></svg>
              Original products
            </span>
            <span>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/></svg>
              Secure payment
            </span>
          </div>
        </div>

        <div className="collage" aria-label="Featured products">
          {collage.map((p, i) => (
            <Link key={p.id} className={`pol pol${i + 1}`} href={`/retail/products/${p.slug || p.id}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={productImage(p)} alt={`${p.brand} ${p.name}`} />
              <div className="pol-tag">
                <b>{p.name}</b>
                <i>
                  {p.brand} · {formatTry(p.price)}
                </i>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="gp-sec home-after-hero" aria-label="Shop by category">
        <div className="cat-tiles">
          {CAT_TILES.map((c) => (
            <Link key={c.label} className={`cat-tile${c.big ? ' big' : ''}`} href={c.href}>
              <div className="ct-img">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={c.img} alt="" loading="lazy" />
              </div>
              <span>{c.label}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="gp-sec" aria-label="Shop by gender">
        <div className="gender-tiles">
          <Link className="gtile" href="/retail/products?search=women">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="https://images.unsplash.com/photo-1535043934128-cf0b28d52f95?w=500&q=80&auto=format&fit=crop" alt="" loading="lazy" />
            <span>
              <b>Women</b>
              <em>Heels, flats, boots, sneakers</em>
            </span>
          </Link>
          <Link className="gtile" href="/retail/products?search=men">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="https://images.unsplash.com/photo-1552422554-0d5af0c79fc6?w=500&q=80&auto=format&fit=crop" alt="" loading="lazy" />
            <span>
              <b>Men</b>
              <em>Classic, casual, boots, sneakers</em>
            </span>
          </Link>
          <Link className="gtile" href="/retail/products?search=kids">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="https://images.unsplash.com/photo-1678192568478-9488ee55def6?w=500&q=80&auto=format&fit=crop" alt="" loading="lazy" />
            <span>
              <b>Kids</b>
              <em>Sizes 26–34</em>
            </span>
          </Link>
        </div>
      </section>

      <RetailFeaturedStrip />

      <section className="gp-sec" aria-label="Size Finder">
        <div className="fit-band">
          <div className="fb-ico" aria-hidden="true">📏</div>
          <div className="fb-txt">
            <h2>Never guess your shoe size again</h2>
            <p>
              Tell us your foot length once. We recommend the right size on every shoe — based on how each model really
              fits, from what buyers report.
            </p>
          </div>
          <div className="fb-act">
            <button type="button" className="btn-dark" onClick={() => setSizeFinderOpen(true)}>
              Find my size
            </button>
          </div>
        </div>
      </section>

      <section className="gp-sec" id="deals">
        <div className="sec-hdr">
          <div>
            <div className="sec-ttl">{campaign.alive ? 'Autumn Deals' : 'On sale'}</div>
            <div className="sec-sub">
              {campaign.alive
                ? `Up to ${CAMPAIGN_MAX_OFF}% off · until ${campaign.endLabel || '1 November'}`
                : `Up to ${CAMPAIGN_MAX_OFF}% off`}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            {campaign.alive ? (
              <span className="countdown" aria-label="Time left">
                Ends in <b>{campaign.label}</b>
              </span>
            ) : null}
            <Link className="gp-sec-more" href="/retail/products?sort=sale">
              See all deals →
            </Link>
          </div>
        </div>
        <div className="gp-grid-cards home-row">
          {deals.map((p) => (
            <DemoProductCard key={p.id} product={p} />
          ))}
        </div>
        <p className="deal-note">Crossed-out prices are the lowest price of the last 30 days before the discount.</p>
      </section>

      <section className="gp-sec" aria-label="Offers">
        <div className="promo-row two">
          <Link className="promo p1" href="/retail/products?sort=sale">
            <h3>Up to 25% off</h3>
            <p>Discounts on shoes, beauty and clothing until the end of the campaign.</p>
            <span className="go">Shop the deals →</span>
          </Link>
          <div className="promo p3">
            <h3>₺100 off your first order</h3>
            <p>On orders over ₺1.000. Enter the code at checkout.</p>
            <button type="button" className="code" onClick={copyCode} aria-label="Copy code HOSGELDIN100">
              {copied ? 'Copied!' : 'HOSGELDIN100'} <span aria-hidden="true">⧉</span>
            </button>
          </div>
        </div>
      </section>

      <section className="gp-sec">
        <div className="sec-hdr">
          <div className="sec-ttl">New in</div>
          <Link className="gp-sec-more" href="/retail/products?filter=new">
            See all new →
          </Link>
        </div>
        <div className="pill-row" role="group" aria-label="Filter new arrivals">
          {(
            [
              ['all', 'All'],
              ['kadin', 'Women'],
              ['erkek', 'Men'],
              ['cocuk', 'Kids'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`fpill${newGender === id ? ' active' : ''}`}
              onClick={() => setNewGender(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="gp-grid-cards home-row">
          {newest.map((p) => (
            <DemoProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      <section className="gp-sec">
        <div className="sec-hdr">
          <div className="sec-ttl">Bestselling shoes</div>
          <Link className="gp-sec-more" href="/retail/products?search=shoe">
            See all →
          </Link>
        </div>
        <div className="gp-grid-cards home-row">
          {best.map((p) => (
            <DemoProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      <section className="gp-sec">
        <div className="sec-hdr">
          <div>
            <div className="sec-ttl">Brands</div>
            <div className="sec-sub">Official stores — every product ships from the brand itself</div>
          </div>
        </div>
        <div className="brand-grid">
          {brands.map((b) => (
            <Link key={b.name} className="brand-card" href={b.href}>
              <span className="brand-mark">{b.mark}</span>
              <div>
                <b>{b.name}</b>
                <span>{b.blurb}</span>
                <em>{b.meta}</em>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {reviews.length > 0 && (
        <section className="gp-sec">
          <div className="sec-hdr">
            <div>
              <div className="sec-ttl">Latest reviews</div>
              <div className="sec-sub">From buyers of these products</div>
            </div>
          </div>
          <div className="review-strip">
            {reviews.map((r) => (
              <Link key={r.id} href={`/retail/products/${r.product.slug}`} className="rev-card">
                <div className="rev-top">
                  <span className="rev-av">{r.author.slice(0, 1)}</span>
                  <div>
                    <div className="rev-stars" aria-label={`${r.rating} out of 5`}>
                      {'★'.repeat(r.rating)}
                      {'☆'.repeat(5 - r.rating)}
                    </div>
                    <b>{r.author}</b>
                  </div>
                </div>
                <p>{r.comment}</p>
                <div className="rev-who">
                  <b>{r.product.name}</b>
                  <span>Verified purchase</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="gp-sec">
        <Link className="swap-promo" href="/retail/dashboard/exchanges">
          <div className="sp-ico" aria-hidden="true">
            ⇄
          </div>
          <div>
            <h2>Swap what you never wore</h2>
            <p>
              Shoes still in their box, clothing with tags, sealed beauty — swap them with other members. Every swap is
              checked by Gedikpascha.
            </p>
          </div>
          <span className="sp-go">Browse swaps →</span>
        </Link>
      </section>

      <section className="gp-sec">
        <div className="seller-banner" id="seller">
          <div>
            <h2>Sell on Gedikpascha</h2>
            <p>
              <UiText
                en="Shoe makers and brands: reach buyers across Türkiye. Open an official store, list your first products the same day after verification, and pay commission only when you sell."
                tr="Ayakkabı üreticileri ve markalar: Türkiye genelinde alıcılara ulaşın. Resmi mağazanızı açın, onaydan sonra aynı gün ilk ürünlerinizi ekleyin ve yalnızca sattığınızda komisyon ödeyin."
              />
            </p>
          </div>
          <Link href="/retail/brands/register">Apply to sell →</Link>
        </div>
      </section>
      <SizeFinderModal open={sizeFinderOpen} onClose={() => setSizeFinderOpen(false)} />
    </main>
  );
}
