import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.resolve('Y:\\Cyberpunk item list\\data');
const CW_PATH = path.join(DATA_DIR, 'cyberware.json');
const API = 'https://cyberpunk.fandom.com/api.php';
const HEADERS = { 'User-Agent': 'CyberpunkCollectiblesTracker/1.0 (personal offline use)' };

async function fetchJson(params) {
  const res = await fetch(`${API}?${new URLSearchParams({ format: 'json', ...params }).toString()}`, {
    headers: HEADERS
  });
  return res.json();
}

function cleanWiki(s) {
  return String(s || '')
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '')
    .replace(/<ref[^>]*\/>/gi, '')
    .replace(/<br\s*\/?>/gi, ' · ')
    .replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, '$1')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/\{\{[^{}]*\}\}/g, '')
    .replace(/<\/?[^>]+>/g, '')
    .replace(/'''?/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const SLOT_CATEGORIES = [
  ['Operating System', 'Category:Cyberpunk 2077 Cyberware - Operating system'],
  ['Frontal Cortex', 'Category:Cyberpunk 2077 Cyberware - Frontal cortex'],
  ['Arms', 'Category:Cyberpunk 2077 Cyberware - Arms'],
  ['Face', 'Category:Cyberpunk 2077 Cyberware - Face'],
  ['Skeleton', 'Category:Cyberpunk 2077 Cyberware - Skeleton'],
  ['Hands', 'Category:Cyberpunk 2077 Cyberware - Hands'],
  ['Nervous System', 'Category:Cyberpunk 2077 Cyberware - Nervous system'],
  ['Circulatory System', 'Category:Cyberpunk 2077 Cyberware - Circulatory system'],
  ['Integumentary System', 'Category:Cyberpunk 2077 Cyberware - Integumentary system'],
  ['Legs', 'Category:Cyberpunk 2077 Cyberware - Legs']
];

// Keep our hand-written high-detail entries as priority metadata
const existing = JSON.parse(fs.readFileSync(CW_PATH, 'utf8')).items || [];
const existingByNorm = new Map();
const normName = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
for (const it of existing) existingByNorm.set(normName(it.name), it);

const allItems = [];
const seenIds = new Set();

for (const [slot, catTitle] of SLOT_CATEGORIES) {
  const cm = await fetchJson({
    action: 'query',
    list: 'categorymembers',
    cmtitle: catTitle,
    cmlimit: '100',
    cmtype: 'page'
  });
  const titles = (cm.query?.categorymembers || [])
    .map((m) => m.title)
    .filter((t) => !t.startsWith('Category:') && !/Cyberware$/i.test(t));

  for (let i = 0; i < titles.length; i += 20) {
    const batch = titles.slice(i, i + 20);
    const data = await fetchJson({
      action: 'query',
      titles: batch.join('|'),
      prop: 'revisions',
      rvprop: 'content',
      rvslots: 'main'
    });

    for (const p of Object.values(data.query?.pages || {})) {
      const wt = p.revisions?.[0]?.slots?.main?.['*'] || '';
      if (!wt.includes('Infobox Cyberware')) continue;
      // Skip removed pre-2.0 legacy cyberware if marked cut/removed in infobox
      if (/\bremoved in patch 2\.0\b/i.test(wt.slice(0, 900))) continue;

      const getField = (name) => {
        const re = new RegExp(`^\\|\\s*${name}\\s*=\\s*(.+)$`, 'im');
        const m = wt.match(re);
        return m ? cleanWiki(m[1]) : '';
      };

      const title = getField('title') || p.title;
      const preset = existingByNorm.get(normName(title));

      // Parse capacity (first integer)
      const capStr = getField('capacity');
      const capMatch = capStr.match(/\d+/);
      const capacity = preset ? preset.capacity : capMatch ? Number(capMatch[0]) : 8;

      // Parse RAM (from ram field or effects text)
      const ramField = getField('ram');
      const effectsRaw = getField('effects') || getField('effect');
      let ram = preset ? preset.ram : 0;
      if (!preset) {
        const rm =
          ramField.match(/[+-]?\d+/) ||
          effectsRaw.match(/([+-]\d+)\s*(?:Max\s*)?RAM/i) ||
          wt.match(/\|\s*max_ram\s*=\s*([+-]?\d+)/i);
        if (rm) ram = Number(rm[1] ?? rm[0]);
      }

      const armorStr = getField('armor');
      const typeStr = getField('type') || slot;
      const qualStr = getField('quality').toLowerCase();
      const iconic = preset ? preset.iconic : /iconic/i.test(qualStr) || /iconic/i.test(wt.slice(0, 600));
      const phantomLiberty = preset
        ? preset.phantomLiberty
        : /phantom liberty|dogtown/i.test(wt.slice(0, 1500));

      let rarity = preset?.rarity || 'Legendary';
      if (!preset) {
        if (qualStr.includes('common') && !qualStr.includes('uncommon') && !qualStr.includes('tier 5')) {
          rarity = 'Common';
        } else if (qualStr.includes('tier 5') || qualStr.includes('legendary') || iconic) {
          rarity = 'Legendary';
        } else if (qualStr.includes('tier 4') || qualStr.includes('epic')) {
          rarity = 'Epic';
        } else {
          rarity = 'Legendary';
        }
      }

      const effect =
        preset?.effect ||
        [effectsRaw, armorStr ? `Armor: ${armorStr}` : ''].filter(Boolean).join(' · ') ||
        'Standard Ripperdoc implant (scales with Tier 1–5++).';

      const whereToGet =
        preset?.whereToGet ||
        (phantomLiberty
          ? 'Buy from Dogtown Ripperdocs (Phantom Liberty).'
          : 'Buy from any Night City Ripperdoc (higher tiers unlock as you level up).');

      let id =
        preset?.id ||
        `cw-${title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')}`;
      if (seenIds.has(id)) continue;
      seenIds.add(id);

      allItems.push({
        id,
        name: title,
        slot,
        subType: preset?.subType || typeStr || slot,
        rarity,
        iconic,
        phantomLiberty,
        capacity,
        ram,
        effect,
        whereToGet
      });
    }
  }
}

// Ensure any curated item that didn't match a category name is still preserved
for (const it of existing) {
  if (!seenIds.has(it.id)) {
    seenIds.add(it.id);
    allItems.push(it);
  }
}

allItems.sort((a, b) => a.slot.localeCompare(b.slot) || (b.iconic ? 1 : 0) - (a.iconic ? 1 : 0) || a.name.localeCompare(b.name));

fs.writeFileSync(
  CW_PATH,
  JSON.stringify(
    {
      schemaVersion: 1,
      title: 'Cyberpunk 2077 Complete Cyberware Hub',
      items: allItems
    },
    null,
    2
  ),
  'utf8'
);
fs.rmSync(path.join(DATA_DIR, '_cw_raw.txt'), { force: true });

const bySlot = {};
for (const i of allItems) bySlot[i.slot] = (bySlot[i.slot] || 0) + 1;
console.log(`Saved ${allItems.length} total Cyberware implants!`, bySlot);
