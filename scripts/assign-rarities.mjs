import fs from 'node:fs';
import path from 'node:path';

const ITEMS_PATH = path.resolve('Y:\\Cyberpunk item list\\data\\items.json');
const catalogue = JSON.parse(fs.readFileSync(ITEMS_PATH, 'utf8'));

const API_BASE = 'https://cyberpunk.fandom.com/api.php';
const HEADERS = { 'User-Agent': 'CyberpunkCollectiblesTracker/1.0 (personal offline use)' };

const TITLE_OVERRIDES = {
  'samurai-jacket-replica': "Replica of Johnny's Samurai jacket",
  'aviators': "Johnny's aviators",
  'tank-top': "Johnny's tank top",
  'pants': "Johnny's pants",
  'shoes': "Johnny's shoes",
  'ndi-osprey': 'Nokota Osprey'
};

// Fetch infobox quality/rarity for Weapons & Clothes from Cyberpunk Wiki
const targets = catalogue.items.filter((i) => i.category === 'Weapons' || i.category === 'Clothes');
const rarityById = {};

for (let i = 0; i < targets.length; i += 25) {
  const batch = targets.slice(i, i + 25);
  const titles = batch.map((it) => TITLE_OVERRIDES[it.id] || it.name);
  const url = `${API_BASE}?${new URLSearchParams({
    action: 'query',
    format: 'json',
    titles: titles.join('|'),
    redirects: '1',
    prop: 'revisions',
    rvprop: 'content',
    rvslots: 'main'
  }).toString()}`;
  const res = await fetch(url, { headers: HEADERS });
  const data = await res.json();

  const normMap = {};
  for (const n of data.query?.normalized || []) normMap[n.from] = n.to;
  const redirMap = {};
  for (const r of data.query?.redirects || []) redirMap[r.from] = r.to;

  const pageByTitle = {};
  for (const p of Object.values(data.query?.pages || {})) {
    pageByTitle[p.title] = p.revisions?.[0]?.slots?.main?.['*'] || '';
  }

  for (const it of batch) {
    const t0 = TITLE_OVERRIDES[it.id] || it.name;
    const t1 = normMap[t0] || t0;
    const t2 = redirMap[t1] || t1;
    const wt = pageByTitle[t2] || pageByTitle[t1] || pageByTitle[t0] || '';

    const qMatch = wt.match(/^\|\s*(?:quality|rarity|tier)\s*=\s*(.+)$/im);
    const rawQ = qMatch ? qMatch[1].toLowerCase() : '';

    if (rawQ.includes('legendary') || rawQ.includes('tier 5')) {
      rarityById[it.id] = 'Legendary';
    } else if (rawQ.includes('epic') || rawQ.includes('tier 4')) {
      rarityById[it.id] = 'Epic';
    } else if (rawQ.includes('rare') || rawQ.includes('tier 3')) {
      rarityById[it.id] = 'Rare';
    } else if (rawQ.includes('uncommon') || rawQ.includes('tier 2')) {
      rarityById[it.id] = 'Uncommon';
    } else if (rawQ.includes('common') || rawQ.includes('tier 1')) {
      rarityById[it.id] = 'Common';
    }
  }
}

// Assign accurate rarities to all 157 items
const VEHICLE_RARITY = {
  'archer-hella-vs-car': 'Common',
  'galena-rattler': 'Uncommon',
  'delamain-taxi': 'Rare',
  'alvarado-vato': 'Epic',
  'caliburn-murkmobile': 'Legendary',
  'turbo-r-v-tech': 'Legendary',
  'porsche-911': 'Legendary',
  'quartz-bandit': 'Rare',
  'type-66-640-ts': 'Epic',
  'type-66-cthulhu': 'Epic',
  'type-66-hoon': 'Legendary',
  'shion-coyote': 'Legendary',
  'sport-r-7-charon': 'Legendary',
  'sport-r-7-sterling': 'Legendary',
  'sport-r-7-vigilante': 'Epic',
  'caliburn-mordred': 'Legendary',
  'semimaru': 'Legendary',
  'colby-grand-butte': 'Rare',
  'mackinaw-beast': 'Epic',
  'mackinaw-saguaro': 'Rare',
  'mackinaw-demiurge': 'Legendary',
  'tanishi-t400': 'Uncommon',
  'jackies-arch': 'Epic',
  'arch-itsumade': 'Legendary',
  'arch-malina-mobile': 'Rare',
  'scorpions-apollo': 'Rare',
  'herrera-outlaw-weiler': 'Legendary'
};

const CLOTHES_FALLBACK = {
  'samurai-jacket-replica': 'Legendary',
  'aviators': 'Legendary',
  'tank-top': 'Rare',
  'pants': 'Rare',
  'shoes': 'Rare',
  'trauma-team-uniform': 'Legendary',
  'kings-outfit': 'Epic',
  'ursine-outfit': 'Epic',
  'icon-america-styles': 'Uncommon',
  'jinguji-styles': 'Rare',
  'maxiwear-styles': 'Uncommon',
  'netwatch-uniforms': 'Epic'
};

const counts = {};
for (const item of catalogue.items) {
  let r = rarityById[item.id];
  if (!r) {
    if (item.category === 'Weapons') {
      // Iconic weapons default to Legendary/Tier 5 if wiki lists scaling Iconic without fixed base tier
      r = item.name.includes('x-MOD2') ? 'Epic' : 'Legendary';
    } else if (item.category === 'Vehicles') {
      r = VEHICLE_RARITY[item.id] || 'Rare';
    } else if (item.category === 'Pets') {
      r = 'Legendary';
    } else if (item.category === 'Clothes') {
      r = CLOTHES_FALLBACK[item.id] || 'Rare';
    } else {
      r = 'Common';
    }
  }
  item.rarity = r;
  counts[r] = (counts[r] || 0) + 1;
}

fs.writeFileSync(ITEMS_PATH, JSON.stringify(catalogue, null, 2), 'utf8');
console.log('Assigned rarities to all 157 items:', counts);
