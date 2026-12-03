import fs from 'node:fs';
import path from 'node:path';

const ITEMS_PATH = path.resolve('Y:\\Cyberpunk item list\\data\\items.json');
const API = 'https://cyberpunk.fandom.com/api.php';
const HEADERS = { 'User-Agent': 'CyberpunkCollectiblesTracker/1.0 (personal offline use)' };

const res = await fetch(
  `${API}?${new URLSearchParams({
    action: 'query',
    format: 'json',
    list: 'backlinks',
    bltitle: 'Herold Lowe',
    bllimit: '200',
    blnamespace: '0'
  }).toString()}`,
  { headers: HEADERS }
);
const data = await res.json();
const backlinkTitles = (data.query?.backlinks || []).map((b) => b.title);
console.log('Herold Lowe backlinks found:', backlinkTitles.length);

const norm = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
const blSet = new Set(backlinkTitles.map(norm));

const catalogue = JSON.parse(fs.readFileSync(ITEMS_PATH, 'utf8'));

// Explicit special statuses for Herold Lowe (Dogtown Black Market at EBM Petrochem Stadium)
const EXCLUSIVE_IDS = new Set(['order']);
const DIRECT_OR_AIRDROP_IDS = new Set(['alabai', 'taigan', 'apparition']);
const NOT_SOLD_ENDING_OR_REWARD = new Set([
  'pride',
  'prejudice',
  'amnesty',
  'ba-xing-chong',
  'caretakers-spade',
  'scorch',
  'black-unicorn',
  'gwynbleidd',
  'yasha'
]);

let vendorCount = 0;
for (const item of catalogue.items) {
  if (item.category !== 'Weapons') continue;

  const isLinked =
    blSet.has(norm(item.name)) ||
    /Herold/i.test(item.howToGet || '');

  if (EXCLUSIVE_IDS.has(item.id)) {
    item.dogtownVendor = 'Exclusive — Buy from Herold Lowe (EBM Petrochem Stadium, Dogtown) only.';
    item.dogtownVendorAvailable = true;
    vendorCount++;
  } else if (item.id === 'apparition') {
    item.dogtownVendor =
      'Yes — Sold by Herold Lowe (Dogtown Stadium) if you are NOT Corpo V (or if missed in War Pigs).';
    item.dogtownVendorAvailable = true;
    vendorCount++;
  } else if (DIRECT_OR_AIRDROP_IDS.has(item.id)) {
    item.dogtownVendor =
      'Yes — Can be bought directly from Herold Lowe (Dogtown Stadium) or found in Dogtown airdrops.';
    item.dogtownVendorAvailable = true;
    vendorCount++;
  } else if (NOT_SOLD_ENDING_OR_REWARD.has(item.id)) {
    item.dogtownVendor = 'No — Ending / account-link / promo weapon cannot be bought from Herold Lowe.';
    item.dogtownVendorAvailable = false;
  } else if (isLinked) {
    item.dogtownVendor =
      'If missed — Sold by Herold Lowe (Dogtown Black Market, Phantom Liberty) only after you had a chance to loot it and missed it (not sold if locked out by an opposite quest choice).';
    item.dogtownVendorAvailable = true;
    vendorCount++;
  } else {
    item.dogtownVendor = '';
    item.dogtownVendorAvailable = false;
  }
}

fs.writeFileSync(ITEMS_PATH, JSON.stringify(catalogue, null, 2), 'utf8');
console.log(`Tagged ${vendorCount} weapons with Dogtown Black Market (Herold Lowe) vendor info.`);
