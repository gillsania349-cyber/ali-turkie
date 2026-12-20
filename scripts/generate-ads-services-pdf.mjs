#!/usr/bin/env node
/**
 * Generates a client-facing PDF explaining three promotion services.
 */
import PDFDocument from 'pdfkit';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(__dirname, '..', 'docs', 'Promotion-Services-Overview.pdf');

fs.mkdirSync(path.dirname(OUT), { recursive: true });

const doc = new PDFDocument({
  size: 'A4',
  margins: { top: 56, bottom: 56, left: 56, right: 56 },
  info: {
    Title: 'Promotion & Advertising Services Overview',
    Author: 'Platform Team',
    Subject: 'On-site featured ads, paid social/search ads, and SEO packages',
  },
});

const stream = fs.createWriteStream(OUT);
doc.pipe(stream);

const colors = {
  ink: '#1a1a1a',
  muted: '#555555',
  accent: '#0b5fff',
  line: '#e5e5e5',
  card: '#f7f8fa',
  green: '#0d7a4f',
};

function hr() {
  const y = doc.y + 6;
  doc
    .strokeColor(colors.line)
    .lineWidth(1)
    .moveTo(56, y)
    .lineTo(doc.page.width - 56, y)
    .stroke();
  doc.moveDown(1.2);
}

function sectionTitle(num, title) {
  doc.moveDown(0.6);
  doc
    .fillColor(colors.accent)
    .font('Helvetica-Bold')
    .fontSize(11)
    .text(`METHOD ${num}`);
  doc
    .fillColor(colors.ink)
    .font('Helvetica-Bold')
    .fontSize(16)
    .text(title, { width: 480 });
  doc.moveDown(0.4);
}

function body(text) {
  doc
    .fillColor(colors.muted)
    .font('Helvetica')
    .fontSize(10.5)
    .text(text, { width: 480, align: 'left', lineGap: 2.5 });
  doc.moveDown(0.55);
}

function bullet(text) {
  doc
    .fillColor(colors.muted)
    .font('Helvetica')
    .fontSize(10.5)
    .text(`•  ${text}`, { width: 480, indent: 8, lineGap: 2 });
}

function subhead(text) {
  doc.moveDown(0.35);
  doc
    .fillColor(colors.ink)
    .font('Helvetica-Bold')
    .fontSize(11)
    .text(text);
  doc.moveDown(0.25);
}

function flowBox(lines) {
  const startY = doc.y;
  const pad = 12;
  const textWidth = 456;
  doc.font('Helvetica').fontSize(10);
  let height = pad * 2;
  for (const line of lines) {
    height += doc.heightOfString(line, { width: textWidth }) + 4;
  }
  doc
    .roundedRect(56, startY, 480, height, 6)
    .fill(colors.card);
  doc.fillColor(colors.ink).font('Helvetica').fontSize(10);
  let y = startY + pad;
  for (const line of lines) {
    doc.text(line, 56 + pad, y, { width: textWidth, lineGap: 1 });
    y = doc.y + 4;
  }
  doc.y = startY + height + 10;
  doc.x = 56;
}

// ——— Cover / intro ———
doc
  .fillColor(colors.accent)
  .font('Helvetica-Bold')
  .fontSize(11)
  .text('BUSINESS PROPOSAL');

doc
  .fillColor(colors.ink)
  .font('Helvetica-Bold')
  .fontSize(22)
  .text('Promotion & Advertising Services', { width: 480 });

doc
  .fillColor(colors.muted)
  .font('Helvetica')
  .fontSize(11)
  .text('How sellers can pay the platform to grow visibility and sales', {
    width: 480,
  });

doc.moveDown(0.4);
doc
  .fillColor(colors.muted)
  .fontSize(9)
  .text(`Prepared for client discussion  ·  ${new Date().toLocaleDateString('en-GB')}`);

hr();

body(
  'This document explains three clear ways sellers (or brands) can pay our platform to promote their products. In every case, the customer pays us first. We then deliver the service — either inside our website, through paid ads on Google / Meta / Instagram / YouTube, or through SEO work so their products rank better in search.',
);

subhead('At a glance');
bullet('Method 1 — Featured ads on our website (internal promotion)');
bullet('Method 2 — Paid packages for Google Ads, Meta, Instagram & YouTube (we run the ads; traffic shows on our portal)');
bullet('Method 3 — SEO packages (keywords & optimisation so product searches surface them first)');
doc.moveDown(0.5);

// ——— Method 1 ———
sectionTitle('1', 'Featured Ads Inside Our Website');
body(
  'Sellers pay us to boost their products or posts inside our own platform. After payment, we mark their listing as “featured” for a chosen period. Featured items appear in premium places such as the homepage, category tops, search results, or the social feed.',
);

subhead('How it works');
flowBox([
  '1. Seller chooses a product / post and a featured package (e.g. 3, 7, or 30 days).',
  '2. Seller pays our platform (card or local payment provider).',
  '3. Our system activates “featured” status until the package expires.',
  '4. Visitors on our website see that product in highlighted positions.',
]);

subhead('What the seller gets');
bullet('Higher visibility to users already browsing our marketplace / social shop');
bullet('Clear duration and placement (homepage, category, feed boost, etc.)');
bullet('Automatic start and end — no need for Google or Meta accounts');
bullet('Performance can be shown in their seller dashboard (views, clicks, favourites)');

subhead('Why this method');
body(
  'This is the simplest and most controlled option. We own the inventory (ad slots on the site), collect payment, and deliver immediately. Ideal as the first product to launch.',
);

// ——— Method 2 ———
sectionTitle('2', 'Paid Ad Packages — Google, Meta, Instagram & YouTube');
body(
  'Sellers pay us according to advertising packages we define. We use that budget (minus our service fee) to run campaigns on Google Ads, YouTube, Facebook, and Instagram. Campaign results and traffic are reported back inside our portal so the seller can see what their spend achieved.',
);

subhead('How it works');
flowBox([
  '1. Seller selects a package (budget + channels, e.g. Instagram + Facebook, or Google + YouTube).',
  '2. Seller pays our platform — one invoice, one checkout.',
  '3. Our team (or automation) creates and runs the ads on Google Ads / Meta Ads Manager.',
  '4. Ads send visitors to the seller’s product pages on our website (or agreed landing pages).',
  '5. Our portal shows traffic and results: impressions, clicks, spend used, and visits.',
]);

subhead('What packages typically include');
bullet('Channel mix (Google Search, YouTube, Instagram, Facebook — or a combination)');
bullet('Budget size and campaign length (e.g. 7-day starter, 30-day growth)');
bullet('Creative support (image/video guidelines or basic creative setup)');
bullet('Reporting inside our portal — not only inside Google/Meta dashboards');

subhead('Important note for the client');
body(
  'Sellers do not need to open their own Google or Meta advertising accounts at the start. They pay us; we run the ads under managed ad accounts and show the traffic and performance on our portal. This keeps the experience simple and keeps quality under our control.',
);

subhead('Why this method');
body(
  'This reaches new customers outside our website — people searching on Google or scrolling Instagram/Facebook/YouTube — and brings them into our platform to view and buy the seller’s products.',
);

// ——— Method 3 ———
sectionTitle('3', 'SEO Packages — Keywords & Search Visibility');
body(
  'Sellers pay us for SEO (Search Engine Optimisation) work. We research and apply the right keywords and on-page improvements so that when shoppers search for that type of product — on our platform search and/or on Google — the seller’s products are more likely to appear first or near the top.',
);

subhead('How it works');
flowBox([
  '1. Seller chooses an SEO package (basic listing optimisation, category keywords, or broader content).',
  '2. Seller pays our platform.',
  '3. We add / improve product titles, descriptions, tags, categories, and keyword targeting.',
  '4. On our website: search and category ranking favour well-optimised listings.',
  '5. Optionally for Google: we improve public product pages (titles, meta text, structure) so relevant searches can surface them.',
]);

subhead('What “showing first” means in practice');
bullet('Inside our platform — better ranking in site search and category browsing for matching keywords');
bullet('On Google (where applicable) — stronger chance to appear for product-related searches over time');
bullet('Ongoing or package-based work — SEO is not usually a one-click switch; results build over days/weeks');

subhead('Why this method');
body(
  'Unlike paid ads that stop when the budget ends, good SEO improves organic discovery. Sellers who sell shoes, soap, electronics, etc. benefit when customers searching those product types find their listings first.',
);

// ——— Comparison ———
if (doc.y > 620) doc.addPage();
else doc.moveDown(0.8);

doc
  .fillColor(colors.ink)
  .font('Helvetica-Bold')
  .fontSize(16)
  .text('Comparison — Which Method for What?');
doc.moveDown(0.4);

const rows = [
  ['Goal', 'Best method'],
  ['Boost sales to people already on our site', 'Method 1 — Featured on website'],
  ['Bring new visitors from Google / social apps', 'Method 2 — Paid ad packages'],
  ['Rank better for product-type searches over time', 'Method 3 — SEO packages'],
  ['Fastest to launch', 'Method 1'],
  ['Widest new audience', 'Method 2'],
  ['Long-term organic growth', 'Method 3'],
];

const col1 = 200;
const col2 = 280;
let tableY = doc.y;
rows.forEach((row, i) => {
  const isHead = i === 0;
  doc
    .font(isHead ? 'Helvetica-Bold' : 'Helvetica')
    .fontSize(9.5)
    .fillColor(isHead ? colors.ink : colors.muted);
  doc.text(row[0], 56, tableY, { width: col1 });
  doc.text(row[1], 56 + col1, tableY, { width: col2 });
  tableY += 18;
  if (i === 0) {
    doc
      .strokeColor(colors.line)
      .moveTo(56, tableY - 4)
      .lineTo(536, tableY - 4)
      .stroke();
  }
});
doc.y = tableY + 12;
doc.x = 56;

// ——— Money flow ———
subhead('How money always flows');
flowBox([
  'Seller / brand  →  pays our platform  →  we deliver the service',
  '',
  'Method 1: payment activates featured placement on our website.',
  'Method 2: payment funds Google / Meta / Instagram / YouTube ads that we run; results show in our portal.',
  'Method 3: payment funds SEO work (keywords & optimisation) so matching product searches surface them higher.',
]);

subhead('Recommended rollout');
bullet('Phase 1 — Launch Method 1 (on-site featured packages)');
bullet('Phase 2 — Add Method 2 (managed Google / Meta / Instagram / YouTube packages + portal reporting)');
bullet('Phase 3 — Add Method 3 (SEO packages for listings and search visibility)');

doc.moveDown(1);
hr();
doc
  .fillColor(colors.muted)
  .font('Helvetica')
  .fontSize(9)
  .text(
    'This document is for planning and client discussion. Final package prices, durations, and channel mixes can be defined in a separate commercial offer.',
    { width: 480 },
  );

doc.end();

await new Promise((resolve, reject) => {
  stream.on('finish', resolve);
  stream.on('error', reject);
});

console.log('Wrote', OUT);
