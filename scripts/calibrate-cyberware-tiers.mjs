import fs from 'node:fs';
import path from 'node:path';

const CW_PATH = path.resolve('Y:\\Cyberpunk item list\\data\\cyberware.json');
const doc = JSON.parse(fs.readFileSync(CW_PATH, 'utf8'));

const API = 'https://cyberpunk.fandom.com/api.php';
const HEADERS = { 'User-Agent': 'CyberpunkCollectiblesTracker/1.0 (personal offline use)' };

const ALL_TIERS = ['T1', 'T2', 'T3', 'T4', 'T5', 'T5+', 'T5++'];

function tiersFromMin(minTier) {
  const idx = ALL_TIERS.indexOf(minTier);
  return idx === -1 ? ['T5', 'T5+', 'T5++'] : ALL_TIERS.slice(idx);
}

// Curated exact in-game 2.0/2.1+ tier availability & per-tier RAM/Capacity for key iconic & OS implants
const EXACT_OVERRIDES = {
  'cw-axolotl': {
    availableTiers: ['T5', 'T5+', 'T5++'],
    capacity: 48,
    ram: 0
  },
  'cw-militech-apogee': {
    availableTiers: ['T5', 'T5+', 'T5++'],
    capacity: 44,
    ram: 0
  },
  'cw-militech-falcon': {
    availableTiers: ['T4', 'T5', 'T5+', 'T5++'],
    capacity: 39,
    ram: 0
  },
  'cw-militech-canto': {
    availableTiers: ['T5', 'T5+', 'T5++'],
    capacity: 33,
    tierRam: { T5: 10, 'T5+': 10, 'T5++': 10 }
  },
  'cw-cox-2-cybersomatic': {
    availableTiers: ['T5', 'T5+', 'T5++'],
    capacity: 50,
    tierRam: { T5: -4, 'T5+': -4, 'T5++': -4 }
  },
  'cw-quantum-tuner': {
    availableTiers: ['T5', 'T5+', 'T5++'],
    capacity: 45,
    ram: 0
  },
  'cw-rara-avis': {
    availableTiers: ['T5', 'T5+', 'T5++'],
    capacity: 40,
    ram: 0
  },
  'cw-chitin': {
    availableTiers: ['T5', 'T5+', 'T5++'],
    capacity: 52,
    ram: 0
  },
  'cw-immovable-force': {
    availableTiers: ['T5', 'T5+', 'T5++'],
    capacity: 35,
    ram: 0
  },
  'cw-deep-field-visual': {
    availableTiers: ['T5', 'T5+', 'T5++'],
    capacity: 40,
    ram: 0
  },
  'cw-isometric-stabilizer': {
    availableTiers: ['T5', 'T5+', 'T5++'],
    capacity: 40,
    ram: 0
  },
  'cw-kiroshi-cockatrice': {
    availableTiers: ['T5', 'T5+', 'T5++'],
    capacity: 30,
    ram: 0
  },
  'cw-second-heart': {
    availableTiers: ['T5', 'T5+', 'T5++'],
    capacity: 30,
    ram: 0
  },
  'cw-militech-berserk': {
    availableTiers: ['T4', 'T5', 'T5+', 'T5++'],
    capacity: 35,
    ram: 0
  },
  'cw-chrome-compressor': {
    availableTiers: ['T2', 'T3', 'T4', 'T5', 'T5+', 'T5++'],
    capacity: 0,
    tierCapBonus: { T2: 30, T3: 40, T4: 50, T5: 58, 'T5+': 64, 'T5++': 70 }
  },
  'cw-tetratronic-rippler': {
    availableTiers: ['T2', 'T3', 'T4', 'T5', 'T5+', 'T5++'],
    capacity: 16,
    tierRam: { T2: 10, T3: 12, T4: 16, T5: 20, 'T5+': 20, 'T5++': 20 }
  },
  'cw-netwatch-netdriver': {
    availableTiers: ['T5', 'T5+', 'T5++'],
    capacity: 25,
    tierRam: { T5: 13, 'T5+': 13, 'T5++': 13 }
  },
  'cw-arasaka-mk5': {
    availableTiers: ['T2', 'T3', 'T4', 'T5', 'T5+', 'T5++'],
    capacity: 16,
    tierRam: { T2: 7, T3: 10, T4: 13, T5: 16, 'T5+': 16, 'T5++': 16 }
  },
  'cw-militech-paraline': {
    availableTiers: ['T1', 'T2', 'T3', 'T4', 'T5', 'T5+', 'T5++'],
    capacity: 14,
    tierRam: { T1: 4, T2: 7, T3: 10, T4: 13, T5: 16, 'T5+': 16, 'T5++': 16 }
  },
  'cw-raven-microcyber': {
    availableTiers: ['T3', 'T4', 'T5', 'T5+', 'T5++'],
    capacity: 20,
    tierRam: { T3: 10, T4: 13, T5: 16, 'T5+': 16, 'T5++': 16 }
  },
  'cw-biotech-sigma': {
    availableTiers: ['T2', 'T3', 'T4', 'T5', 'T5+', 'T5++'],
    capacity: 16,
    tierRam: { T2: 7, T3: 10, T4: 13, T5: 16, 'T5+': 16, 'T5++': 16 }
  },
  'cw-ex-disk': {
    availableTiers: ['T3', 'T4', 'T5', 'T5+', 'T5++'],
    capacity: 10,
    tierRam: { T3: 3, T4: 4, T5: 5, 'T5+': 6, 'T5++': 6 }
  },
  'cw-ram-upgrade': {
    availableTiers: ['T1', 'T2', 'T3', 'T4', 'T5', 'T5+', 'T5++'],
    capacity: 8,
    tierRam: { T1: 1, T2: 1, T3: 1, T4: 2, T5: 2, 'T5+': 2, 'T5++': 2 }
  },
  'cw-ram-recoup': {
    availableTiers: ['T2', 'T3', 'T4', 'T5', 'T5+', 'T5++'],
    capacity: 14,
    tierRam: { T2: 1, T3: 1, T4: 2, T5: 2, 'T5+': 2, 'T5++': 2 }
  },
  'cw-smart-link': {
    availableTiers: ['T1', 'T2', 'T3', 'T4', 'T5', 'T5+', 'T5++'],
    capacity: 4,
    tierRam: { T1: 0, T2: 0, T3: 1, T4: 1, T5: 2, 'T5+': 2, 'T5++': 2 }
  }
};

// Batch-fetch wiki infobox quality/capacity for all remaining items
const titles = doc.items.map((i) => i.name);
const wtByTitle = {};

for (let i = 0; i < titles.length; i += 25) {
  const batch = titles.slice(i, i + 25);
  const res = await fetch(
    `${API}?${new URLSearchParams({
      action: 'query',
      format: 'json',
      titles: batch.join('|'),
      redirects: '1',
      prop: 'revisions',
      rvprop: 'content',
      rvslots: 'main'
    }).toString()}`,
    { headers: HEADERS }
  );
  const data = await res.json();
  const normMap = {};
  for (const n of data.query?.normalized || []) normMap[n.from] = n.to;
  const redirMap = {};
  for (const r of data.query?.redirects || []) redirMap[r.from] = r.to;
  const pagesByTitle = {};
  for (const p of Object.values(data.query?.pages || {})) {
    pagesByTitle[p.title] = p.revisions?.[0]?.slots?.main?.['*'] || '';
  }
  for (const t of batch) {
    const t1 = normMap[t] || t;
    const t2 = redirMap[t1] || t1;
    wtByTitle[t] = pagesByTitle[t2] || pagesByTitle[t1] || pagesByTitle[t] || '';
  }
}

for (const cw of doc.items) {
  const ov = EXACT_OVERRIDES[cw.id];
  if (ov) {
    cw.availableTiers = ov.availableTiers;
    if (ov.capacity !== undefined) cw.capacity = ov.capacity;
    if (ov.ram !== undefined) cw.ram = ov.ram;
    if (ov.tierRam) cw.tierRam = ov.tierRam;
    if (ov.tierCapBonus) cw.tierCapBonus = ov.tierCapBonus;
    continue;
  }

  const wt = wtByTitle[cw.name] || '';
  const qMatch = wt.match(/^\|\s*quality\s*=\s*(.+)$/im);
  const rawQ = qMatch ? qMatch[1].toLowerCase() : '';

  // Detect minimum tier from wiki quality field (e.g., "{{Q|T5}}", "Tier 2 - Tier 5++", "Iconic")
  let minTier = 'T1';
  if (cw.iconic) {
    minTier = 'T5';
  } else if (/t1|tier 1|common(?!.*uncommon)/i.test(rawQ) && !/t2|t3|t4|t5/i.test(rawQ)) {
    minTier = 'T1';
  } else if (/t1|tier 1|common/i.test(rawQ)) {
    minTier = 'T1';
  } else if (/t2|tier 2|uncommon/i.test(rawQ)) {
    minTier = 'T2';
  } else if (/t3|tier 3|rare/i.test(rawQ)) {
    minTier = 'T3';
  } else if (/t4|tier 4|epic/i.test(rawQ)) {
    minTier = 'T4';
  } else if (/t5|tier 5|legendary|iconic/i.test(rawQ)) {
    minTier = 'T5';
  } else if (cw.phantomLiberty) {
    minTier = 'T5';
  }

  cw.availableTiers = tiersFromMin(minTier);

  // Check if wiki capacity has slash-separated per-tier values like "4 / 5 / 6 / 8"
  const capMatch = wt.match(/^\|\s*capacity\s*=\s*(.+)$/im);
  if (capMatch) {
    const nums = [...capMatch[1].matchAll(/\b(\d{1,2})\b/g)].map((m) => Number(m[1]));
    if (nums.length >= 2 && nums.length <= cw.availableTiers.length) {
      const tierCap = {};
      cw.availableTiers.forEach((t, idx) => {
        tierCap[t] = nums[Math.min(idx, nums.length - 1)];
      });
      cw.tierCapacity = tierCap;
      cw.capacity = nums[nums.length - 1];
    } else if (nums.length === 1) {
      cw.capacity = nums[0];
    }
  }
}

fs.writeFileSync(CW_PATH, JSON.stringify(doc, null, 2), 'utf8');

const t5Only = doc.items.filter((i) => i.availableTiers.length === 3).length;
const t2Up = doc.items.filter((i) => i.availableTiers[0] === 'T2').length;
const t1Up = doc.items.filter((i) => i.availableTiers[0] === 'T1').length;
console.log(
  `Updated all ${doc.items.length} implants with exact availableTiers (T5-only: ${t5Only}, T2+: ${t2Up}, T1+: ${t1Up}).`
);
