#!/usr/bin/env node
/**
 * Client confirmation PDF — detailed step-by-step for all 3 promotion methods.
 */
import PDFDocument from 'pdfkit';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(
  __dirname,
  '..',
  'docs',
  'Promotion-Services-Client-Confirmation-v2.pdf',
);

fs.mkdirSync(path.dirname(OUT), { recursive: true });

const doc = new PDFDocument({
  size: 'A4',
  margins: { top: 52, bottom: 56, left: 52, right: 52 },
  bufferPages: true,
  info: {
    Title: 'Promotion Services — Client Confirmation Document',
    Author: 'Platform Team',
    Subject:
      'Step-by-step confirmation of Featured Ads, Paid Media, and SEO services',
  },
});

const stream = fs.createWriteStream(OUT);
doc.pipe(stream);

const C = {
  ink: '#111111',
  muted: '#4a4a4a',
  accent: '#0a4dcc',
  line: '#dddddd',
  card: '#f5f7fb',
  soft: '#eef3ff',
  ok: '#0b6b45',
};

const PAGE_W = doc.page.width;
const LM = 52;
const CW = PAGE_W - 104; // content width

function ensureSpace(needed = 80) {
  if (doc.y + needed > doc.page.height - 60) doc.addPage();
}

function hr() {
  const y = doc.y + 4;
  doc
    .strokeColor(C.line)
    .lineWidth(1)
    .moveTo(LM, y)
    .lineTo(PAGE_W - LM, y)
    .stroke();
  doc.moveDown(1);
}

function h1(text) {
  ensureSpace(60);
  doc.fillColor(C.ink).font('Helvetica-Bold').fontSize(18).text(text, { width: CW });
  doc.moveDown(0.35);
}

function h2(text) {
  ensureSpace(50);
  doc.moveDown(0.3);
  doc.fillColor(C.accent).font('Helvetica-Bold').fontSize(12).text(text, { width: CW });
  doc.moveDown(0.25);
}

function h3(text) {
  ensureSpace(36);
  doc.moveDown(0.2);
  doc.fillColor(C.ink).font('Helvetica-Bold').fontSize(10.5).text(text, { width: CW });
  doc.moveDown(0.2);
}

function p(text) {
  ensureSpace(40);
  doc
    .fillColor(C.muted)
    .font('Helvetica')
    .fontSize(10)
    .text(text, { width: CW, align: 'left', lineGap: 2.2 });
  doc.moveDown(0.45);
}

function bullet(text) {
  ensureSpace(28);
  doc
    .fillColor(C.muted)
    .font('Helvetica')
    .fontSize(10)
    .text(`•  ${text}`, { width: CW - 4, indent: 4, lineGap: 1.8 });
}

function numbered(n, title, detail) {
  ensureSpace(55);
  doc
    .fillColor(C.ink)
    .font('Helvetica-Bold')
    .fontSize(10)
    .text(`Step ${n}: ${title}`, { width: CW });
  doc
    .fillColor(C.muted)
    .font('Helvetica')
    .fontSize(9.8)
    .text(detail, { width: CW, lineGap: 1.8 });
  doc.moveDown(0.4);
}

function box(lines, fill = C.card) {
  ensureSpace(40);
  const pad = 10;
  const textW = CW - pad * 2;
  doc.font('Helvetica').fontSize(9.5);
  let h = pad * 2;
  for (const line of lines) {
    h += doc.heightOfString(line || ' ', { width: textW }) + 3;
  }
  ensureSpace(h + 8);
  const y0 = doc.y;
  doc.roundedRect(LM, y0, CW, h, 5).fill(fill);
  doc.fillColor(C.ink).font('Helvetica').fontSize(9.5);
  let y = y0 + pad;
  for (const line of lines) {
    doc.text(line || ' ', LM + pad, y, { width: textW, lineGap: 1 });
    y = doc.y + 3;
  }
  doc.y = y0 + h + 8;
  doc.x = LM;
}

function confirmRow(label) {
  ensureSpace(22);
  doc
    .strokeColor('#999')
    .lineWidth(1)
    .roundedRect(LM, doc.y, 11, 11, 2)
    .stroke();
  doc
    .fillColor(C.muted)
    .font('Helvetica')
    .fontSize(9.5)
    .text(label, LM + 18, doc.y - 1, { width: CW - 18 });
  doc.moveDown(0.55);
  doc.x = LM;
}

// ========== COVER ==========
doc
  .fillColor(C.accent)
  .font('Helvetica-Bold')
  .fontSize(10)
  .text('CLIENT CONFIRMATION DOCUMENT');

doc
  .fillColor(C.ink)
  .font('Helvetica-Bold')
  .fontSize(20)
  .text('Promotion & Advertising Services', { width: CW });

doc
  .fillColor(C.muted)
  .font('Helvetica')
  .fontSize(11)
  .text('How sellers pay the platform — and how we deliver each service', {
    width: CW,
  });

doc.moveDown(0.35);
doc
  .fillColor(C.muted)
  .fontSize(9)
  .text(
    `Date: ${new Date().toLocaleDateString('en-GB')}  ·  Purpose: Client understanding & written confirmation`,
  );

hr();

p(
  'This document explains, in clear steps, three promotion services we will offer on the platform. In every case the seller (or brand) pays our platform first. We then deliver the agreed service. Please read each method carefully and tick the confirmation boxes at the end of this document.',
);

h3('The three methods');
bullet('Method 1 — Featured ads on our website (internal promotion)');
bullet(
  'Method 2 — Paid advertising packages (Google Ads, YouTube, Instagram, Facebook / Meta) — we run the ads and show traffic on our portal',
);
bullet(
  'Method 3 — SEO packages (keywords & optimisation so product-type searches surface their listings higher)',
);
doc.moveDown(0.4);

box([
  'Core rule (all methods):',
  'Seller / brand  →  pays OUR platform  →  WE deliver the service.',
  'Sellers do not pay Google or Meta directly through us for Method 2; they pay us, and we manage the spend.',
]);

// ========== METHOD 1 ==========
h1('Method 1 — Featured Ads on Our Website');
p(
  'Sellers pay us to highlight their products or posts inside our own marketplace / social shop. After payment, we mark the listing as “featured” for a fixed period so it appears in premium places (homepage, category top, search boost, social feed, etc.).',
);

h2('Who is involved');
bullet('Seller / brand — chooses what to promote and pays');
bullet('Our platform — receives payment, activates featured status, shows the listing in premium slots');
bullet('Website visitors — see featured items more often while browsing our site');

h2('Step-by-step: how it works');
numbered(
  1,
  'Seller opens promotion',
  'From their dashboard, the seller selects a product (or post) and chooses “Feature on website” / “Boost listing”.',
);
numbered(
  2,
  'Seller picks a package',
  'They choose duration and placement, for example: 3 days homepage highlight, 7 days category top, or 30 days feed boost. Packages and prices are defined by us.',
);
numbered(
  3,
  'Seller pays our platform',
  'Checkout is completed on our website (card or local payment provider). Money is paid to us — not to an external ad network for this method.',
);
numbered(
  4,
  'We activate featured status',
  'Our system marks that product/post as featured and records the start time and end time. No manual Google/Meta setup is needed.',
);
numbered(
  5,
  'Visitors see the boost',
  'While the package is active, the listing appears in the agreed premium positions on our website.',
);
numbered(
  6,
  'Package ends automatically',
  'When the period expires, featured status turns off. The seller can renew by buying another package. Views/clicks can be shown in their dashboard.',
);

h2('What the seller receives');
bullet('Higher visibility to people already using our website');
bullet('Clear start/end dates and agreed placement');
bullet('Simple checkout — no need for a Google or Meta ads account');
bullet('Optional stats in the seller portal (views, clicks, favourites)');

h2('Client confirmation points — Method 1');
confirmRow('I understand sellers pay our platform for on-site featured placement.');
confirmRow('I understand we control packages (price, duration, where ads appear).');
confirmRow('I understand featured status starts after payment and ends when the package expires.');
confirmRow('I approve Method 1 as a service to offer on the platform.');

// ========== METHOD 2 ==========
doc.addPage();
h1('Method 2 — Google, YouTube, Instagram & Facebook Ads');
p(
  'Sellers pay us according to advertising packages we sell. We use that money (after our service fee) to run campaigns on Google Ads, YouTube, Instagram, and Facebook (Meta). Ads send traffic to the seller’s product pages on our website. Results and traffic are displayed inside our portal so the seller can see what happened.',
);

h2('Who is involved');
bullet('Seller / brand — chooses a package and pays us');
bullet('Our platform — collects payment, creates/runs campaigns, shows reporting in the portal');
bullet('Google / Meta (Facebook & Instagram) / YouTube — where the ads are shown to new audiences');
bullet('New visitors — people who click the ads and land on our site / product pages');

h2('Step-by-step: how it works');
numbered(
  1,
  'Seller chooses an ad package',
  'Example packages: “Instagram + Facebook starter”, “Google Search + YouTube”, or a combined multi-channel pack. Each package has a budget size and length (e.g. 7 days / 30 days).',
);
numbered(
  2,
  'Seller provides basic creative info',
  'They select the product(s) to promote and provide images/video (or approve creatives we prepare from their listing). We may review content before spending.',
);
numbered(
  3,
  'Seller pays our platform',
  'One payment to us covering the package. Sellers do not need their own Google Ads or Meta Business account for the basic offer.',
);
numbered(
  4,
  'We allocate budget and run ads',
  'Our team (or later automation) creates campaigns in our managed Google Ads / Meta Ads accounts. Part of the payment is ad spend; part is our management fee (commercial details separate).',
);
numbered(
  5,
  'Ads appear on external platforms',
  'People see the ads while searching on Google, watching YouTube, or scrolling Instagram/Facebook. Clicking takes them to the agreed landing page (usually the product page on our site).',
);
numbered(
  6,
  'Traffic & results show on our portal',
  'Inside the seller’s dashboard we show campaign status and metrics such as: impressions, clicks, amount used, visits to the product page, and campaign live/ended status.',
);
numbered(
  7,
  'Campaign ends / can renew',
  'When the package period or budget is finished, ads stop. The seller can buy another package to continue.',
);

h2('What appears on our portal (reporting)');
bullet('Campaign status: pending review / live / ended');
bullet('Channels used (Google, YouTube, Instagram, Facebook)');
bullet('Traffic summary: impressions, clicks, visits to our site');
bullet('Spend used vs package budget (high-level, seller-friendly)');

h2('Important notes for the client');
box(
  [
    '• External ads reach NEW people outside our website — that is the main benefit of Method 2.',
    '• We manage delivery quality and compliance (reject bad or prohibited creatives).',
    '• Results depend on creative quality, targeting, and market — we do not guarantee sales.',
    '• Full API automation can come later; Phase 1 can be managed/manual fulfilment after payment.',
  ],
  C.soft,
);

h2('Client confirmation points — Method 2');
confirmRow('I understand sellers pay us; we then spend on Google / Meta / Instagram / YouTube.');
confirmRow('I understand traffic and campaign results will be shown inside our portal.');
confirmRow('I understand ads send visitors to product pages on our platform (unless otherwise agreed).');
confirmRow('I understand we do not guarantee sales — we deliver exposure and measurable traffic.');
confirmRow('I approve Method 2 as a service to offer on the platform.');

// ========== METHOD 3 ==========
doc.addPage();
h1('Method 3 — SEO Packages (Keywords & Search Visibility)');
p(
  'Sellers pay us for SEO (Search Engine Optimisation). We research and apply the right keywords and listing improvements so that when shoppers search for that kind of product — on our platform search and, where applicable, on Google — their listings are more likely to appear first or near the top.',
);

h2('Who is involved');
bullet('Seller / brand — chooses an SEO package and pays us');
bullet('Our platform / SEO work — keywords, titles, descriptions, categories, tags, page structure');
bullet('Shoppers — find products more easily when searching for that product type');

h2('Step-by-step: how it works');
numbered(
  1,
  'Seller selects an SEO package',
  'Examples: Basic (optimise one product), Growth (category keywords + several products), or Store (broader listing & content optimisation).',
);
numbered(
  2,
  'Seller pays our platform',
  'Payment is collected by us before work starts.',
);
numbered(
  3,
  'We research keywords for their product type',
  'Example: for “natural soap”, “women’s sneakers”, “wireless headphones” — we identify the words shoppers actually use.',
);
numbered(
  4,
  'We optimise the seller’s listings',
  'We improve product titles, descriptions, tags, categories, and related fields on our platform so search matching is stronger.',
);
numbered(
  5,
  'On-site search ranking improves',
  'When users search our website for that product type, well-optimised listings are more likely to appear higher in results and category browsing.',
);
numbered(
  6,
  'Optional Google SEO (if included in package)',
  'We also improve public product page signals (titles, meta text, structure) so Google can better understand and surface those pages for relevant searches over time.',
);
numbered(
  7,
  'Seller sees progress in the portal',
  'We can show work completed (keywords applied, listings updated) and, over time, ranking/visibility notes. SEO is not instant like a featured badge — results build over days or weeks.',
);

h2('What “showing first” means');
box([
  '1) Inside our website — better position in site search & categories for matching keywords.',
  '2) On Google (when included) — stronger chance to appear for product-related searches over time.',
  '3) Not a paid ad — when the work is done, organic discovery can continue without daily ad spend.',
]);

h2('Client confirmation points — Method 3');
confirmRow('I understand sellers pay us for SEO / keyword optimisation work.');
confirmRow('I understand the goal is better visibility when users search for that product type.');
confirmRow('I understand SEO results build over time and are not an instant “Featured” switch.');
confirmRow('I approve Method 3 as a service to offer on the platform.');

// ========== COMPARISON + MONEY ==========
doc.addPage();
h1('Side-by-side comparison');

const table = [
  ['Topic', 'Method 1 Featured', 'Method 2 Paid Ads', 'Method 3 SEO'],
  ['Who the seller pays', 'Our platform', 'Our platform', 'Our platform'],
  ['Where promotion runs', 'Our website only', 'Google / YT / IG / FB', 'Search (site + optional Google)'],
  ['Speed of effect', 'Immediate after pay', 'Usually within days', 'Days to weeks'],
  ['Stops when', 'Package expires', 'Budget/time ends', 'Ongoing value after work'],
  ['Portal shows', 'Featured status, views', 'Traffic & ad metrics', 'Work done / visibility'],
  ['Seller needs ad accounts?', 'No', 'No (we manage)', 'No'],
];

const cols = [108, 118, 130, 124];
let ty = doc.y;
table.forEach((row, ri) => {
  ensureSpace(28);
  if (ri > 0 && doc.y > doc.page.height - 70) {
    doc.addPage();
    ty = doc.y;
  }
  ty = doc.y;
  let x = LM;
  row.forEach((cell, ci) => {
    doc
      .font(ri === 0 || ci === 0 ? 'Helvetica-Bold' : 'Helvetica')
      .fontSize(8)
      .fillColor(ri === 0 ? C.ink : C.muted)
      .text(cell, x, ty, { width: cols[ci] - 4 });
    x += cols[ci];
  });
  doc.y = ty + 22;
  if (ri === 0) {
    doc
      .strokeColor(C.line)
      .moveTo(LM, doc.y - 4)
      .lineTo(PAGE_W - LM, doc.y - 4)
      .stroke();
  }
});
doc.moveDown(0.6);
doc.x = LM;

h2('Money flow (all methods)');
box([
  'Seller / brand  →  pays OUR platform  →  WE deliver:',
  '',
  'Method 1 → activate featured placement on our website',
  'Method 2 → run Google / YouTube / Instagram / Facebook ads → show traffic on our portal',
  'Method 3 → do SEO / keywords so product-type searches surface them higher',
]);

h2('Suggested order to launch');
numbered(
  1,
  'Launch Method 1 first',
  'Fastest to build: packages, payment, featured flag, placements on site.',
);
numbered(
  2,
  'Add Method 2',
  'Sell packages, take payment, fulfil ads (managed), show traffic in portal.',
);
numbered(
  3,
  'Add Method 3',
  'SEO packages for longer-term ranking inside the platform (and optional Google SEO).',
);

// ========== LIMITATIONS / DOWNSIDES ==========
h1('Important limitations (please read)');
p(
  'Some features depend on third-party platforms (Google, YouTube, Meta / Facebook / Instagram, payment providers, app stores, etc.). If a platform does not allow a feature, rejects an account, blocks an ad, or changes its rules, we cannot force that feature to work.',
);

h2('Downsides / what we cannot guarantee');
bullet(
  'If Google, Meta, Instagram, or YouTube does not allow a campaign, creative, targeting option, or account setup — we cannot run that part.',
);
bullet(
  'Ad accounts may need business verification; if verification fails or spend limits apply, delivery may be delayed or reduced.',
);
bullet(
  'We cannot guarantee sales, ranking #1, or a fixed number of customers — we deliver promotion and visibility within what the systems allow.',
);
bullet(
  'SEO on Google is not fully under our control; Google decides ranking. We improve listings and pages, but we cannot force Google results.',
);
bullet(
  'If a requested website feature conflicts with platform policies, law, or technical limits, we may refuse or redesign that feature.',
);
bullet(
  'External platforms can change APIs, fees, or policies at any time; affected features may need to be updated, paused, or removed.',
);

box(
  [
    'Clear rule for the client:',
    'We build and operate what is possible on OUR website.',
    'For Google / Meta / Instagram / YouTube: we only deliver what those platforms allow.',
    'If they do not allow it — we cannot do that feature.',
  ],
  C.soft,
);

// ========== FINAL CONFIRMATION (no signatures) ==========
h1('Final client confirmation');
p(
  'By ticking below, the client confirms they understand the three methods, the limitations above, and approve this as the planned promotion model. Commercial prices and package names can be agreed separately.',
);

confirmRow('I have read and understood Method 1 (Featured on website).');
confirmRow('I have read and understood Method 2 (Paid Google / Meta / Instagram / YouTube packages + portal traffic).');
confirmRow('I have read and understood Method 3 (SEO / keywords for product search visibility).');
confirmRow('I understand sellers always pay our platform; we deliver the service.');
confirmRow(
  'I understand that if Google / Meta / other platforms do not allow a feature, we cannot provide that feature.',
);
confirmRow('I approve proceeding with this promotion model (prices to be agreed separately).');

doc.moveDown(1);
hr();
doc
  .fillColor(C.muted)
  .font('Helvetica')
  .fontSize(8.5)
  .text(
    'This document is for clarification and client confirmation. It is not a final price list. Package pricing, legal terms, refund rules, and tax invoices should be defined in the commercial agreement.',
    { width: CW },
  );

// page numbers
const pages = doc.bufferedPageRange();
for (let i = 0; i < pages.count; i++) {
  doc.switchToPage(i);
  doc
    .fillColor('#888')
    .font('Helvetica')
    .fontSize(8)
    .text(`Page ${i + 1} of ${pages.count}`, LM, doc.page.height - 36, {
      width: CW,
      align: 'center',
    });
}

doc.end();

await new Promise((resolve, reject) => {
  stream.on('finish', resolve);
  stream.on('error', reject);
});

console.log('Wrote', OUT);
