import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.resolve('Y:\\Cyberpunk item list\\data');
const ITEMS_PATH = path.join(DATA_DIR, 'items.json');
const USER_STATE_PATH = path.join(DATA_DIR, 'user-state.json');
const PICTURES_DIR = path.join(DATA_DIR, 'pictures');

fs.mkdirSync(PICTURES_DIR, { recursive: true });

const catalogue = JSON.parse(fs.readFileSync(ITEMS_PATH, 'utf8'));
const userState = JSON.parse(fs.readFileSync(USER_STATE_PATH, 'utf8'));
if (!userState.entries) userState.entries = {};

const API_BASE = 'https://cyberpunk.fandom.com/api.php';

// Override search / exact wiki titles for items whose checklist name differs from Wiki page title
const TITLE_OVERRIDES = {
  'archer-hella-vs-car': 'Archer Hella EC-D i360',
  'galena-rattler': 'Thorton Galena "Rattler"',
  'delamain-taxi': 'Delamain No. 21',
  'alvarado-vato': 'Villefort Alvarado "Vato"',
  'caliburn-murkmobile': 'Rayfield Caliburn "Murkmobile"',
  'turbo-r-v-tech': 'Quadra Turbo-R V-Tech',
  'porsche-911': 'Porsche 911 II (930) Turbo',
  'quartz-bandit': 'Archer Quartz "Bandit"',
  'type-66-640-ts': 'Quadra Type-66 640 TS',
  'type-66-cthulhu': 'Quadra Type-66 "Cthulhu"',
  'type-66-hoon': 'Quadra Type-66 "Hoon"',
  'shion-coyote': 'Mizutani Shion "Coyote"',
  'sport-r-7-charon': 'Quadra Sport R-7 "Charon"',
  'sport-r-7-sterling': 'Quadra Sport R-7 "Sterling"',
  'sport-r-7-vigilante': 'Quadra Sport R-7 "Vigilante"',
  'caliburn-mordred': 'Rayfield Caliburn "Mordred"',
  'semimaru': 'Yaiba ARV-Q340 Semimaru',
  'colby-grand-butte': 'Thorton Colby "Little Mule"',
  'mackinaw-beast': 'Thorton Mackinaw "Beast"',
  'mackinaw-saguaro': 'Thorton Mackinaw "Saguaro"',
  'mackinaw-demiurge': 'Thorton Mackinaw "Demiurge"',
  'tanishi-t400': 'Makigai Tanishi T400',
  'jackies-arch': "Jackie's ARCH",
  'arch-itsumade': 'ARCH Nazare "Itsumade"',
  'arch-malina-mobile': 'Brennan Apollo "Malina-mobile"',
  'scorpions-apollo': "Scorpion's Apollo",
  'herrera-outlaw-weiler': 'Herrera Outlaw "Weiler"',
  'nibbles-the-cat': 'Nibbles',
  'iguana': 'Iguana (pet)',
  'samurai-jacket-replica': "Replica of Johnny's Samurai jacket",
  'aviators': "Johnny's aviators",
  'tank-top': "Johnny's tank top",
  'pants': "Johnny's pants",
  'shoes': "Johnny's shoes",
  'trauma-team-uniform': 'Trauma Team uniform',
  'kings-outfit': "King's outfit",
  'ursine-outfit': 'Ursine outfit',
  'prototype-shingen-mark-v': 'Prototype: Shingen Mark V',
  'psalm-116': 'Psalm 11:6',
  'divided-we-stand': 'Divided We Stand',
  'problem-solver': 'Problem Solver',
  'moron-labe': 'Moron Labe',
  'comrades-hammer': "Comrade's Hammer",
  'death-and-taxes': 'Death and Taxes',
  'dying-night': 'Dying Night',
  'la-chingona-dorada': 'La Chingona Dorada',
  'malorian-arms-3516': 'Malorian Arms 3516',
  'plan-b': 'Plan B',
  'her-majesty': 'Her Majesty',
  'bald-eagle': 'Bald Eagle',
  'ol-reliable': "Ol' Reliable",
  'bloody-maria': 'Bloody Maria',
  'the-headsman': 'The Headsman',
  'ba-xing-chong': 'Ba Xing Chong',
  'cocktail-stick': 'Cocktail Stick',
  'black-unicorn': 'Black Unicorn',
  'butchers-cleaver': "Butcher's Cleaver",
  'blue-fang': 'Blue Fang',
  'ozobs-nose': "Ozob's Nose",
  'baby-boomer': 'Baby Boomer',
  'caretakers-spade': "Caretaker's Spade",
  'gold-plated-baseball-bat': 'Gold-Plated Baseball Bat',
  'murphys-law': "Murphy's Law",
  'sasquatchs-hammer': "Sasquatch's Hammer",
  'sir-john-phallustiff': 'Sir John Phallustiff',
  'tinker-bell': 'Tinker Bell',
  'widow-maker': 'Widow Maker',
  'wild-dog': 'Wild Dog',
  'pit-bull': 'Pit Bull',
  'ndi-osprey': 'NDI Osprey',
  'ofive': "O'Five",
  'jinchu-maru': 'Jinchu-maru',
  'cut-o-matic-x-mod2': 'Cut-o-Matic x-MOD2',
  'baseball-bat-x-mod2': 'Baseball Bat x-MOD2',
  'claw-x-mod2': 'Claw x-MOD2',
  'achilles-x-mod2': 'Achilles x-MOD2',
  'guillotine-x-mod2': 'Guillotine x-MOD2',
  'kappa-x-mod2': 'Kappa x-MOD2',
  'kyubi-x-mod2': 'Kyubi x-MOD2',
  'lexington-x-mod2': 'Lexington x-MOD2',
  'ma70-hb-x-mod2': 'MA70 HB x-MOD2',
  'pozhar-x-mod2': 'Pozhar x-MOD2',
  'umbra-x-mod2': 'Umbra x-MOD2',
  'hercules-3ax': 'Hercules 3AX',
  'bfc-9000': 'BFC 9000'
};

async function fetchJson(params) {
  const url = `${API_BASE}?${new URLSearchParams({ format: 'json', ...params }).toString()}`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'CyberpunkCollectiblesTracker/1.0 (personal offline use)' }
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

async function resolveWikiPage(item) {
  const preferred = TITLE_OVERRIDES[item.id] || item.name;

  // Try exact title first (with redirects)
  const exact = await fetchJson({
    action: 'query',
    titles: preferred,
    redirects: '1',
    prop: 'pageimages|extracts',
    piprop: 'thumbnail|original',
    pithumbsize: '640',
    explaintext: '1',
    exsectionformat: 'plain'
  });

  const pages = exact.query?.pages || {};
  const page = Object.values(pages)[0];
  if (page && !page.missing && (page.thumbnail?.source || page.original?.source)) {
    return {
      title: page.title,
      imageUrl: page.thumbnail?.source || page.original?.source,
      extract: page.extract || ''
    };
  }

  // Fallback: opensearch / query search
  const search = await fetchJson({
    action: 'query',
    list: 'search',
    srsearch: `${preferred} Cyberpunk 2077`,
    srlimit: '3'
  });
  const hits = search.query?.search || [];
  for (const hit of hits) {
    const q = await fetchJson({
      action: 'query',
      titles: hit.title,
      redirects: '1',
      prop: 'pageimages|extracts',
      piprop: 'thumbnail|original',
      pithumbsize: '640',
      explaintext: '1',
      exsectionformat: 'plain'
    });
    const p = Object.values(q.query?.pages || {})[0];
    if (p && !p.missing && (p.thumbnail?.source || p.original?.source)) {
      return {
        title: p.title,
        imageUrl: p.thumbnail?.source || p.original?.source,
        extract: p.extract || ''
      };
    }
  }

  return { title: preferred, imageUrl: null, extract: page?.extract || '' };
}

function extFromUrlOrType(url, contentType) {
  const ct = (contentType || '').toLowerCase();
  if (ct.includes('webp')) return '.webp';
  if (ct.includes('png')) return '.png';
  if (ct.includes('jpeg') || ct.includes('jpg')) return '.jpg';
  const clean = url.split('?')[0].toLowerCase();
  if (clean.endsWith('.png')) return '.png';
  if (clean.endsWith('.jpg') || clean.endsWith('.jpeg')) return '.jpg';
  if (clean.endsWith('.webp')) return '.webp';
  return '.png';
}

async function downloadImage(url, itemId) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'CyberpunkCollectiblesTracker/1.0 (personal offline use)' }
  });
  if (!res.ok) throw new Error(`Image HTTP ${res.status}`);
  const ext = extFromUrlOrType(url, res.headers.get('content-type'));
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 500) throw new Error('Image too small');
  const filename = `${itemId}${ext}`;
  fs.writeFileSync(path.join(PICTURES_DIR, filename), buf);
  return filename;
}

const CONCURRENCY = 6;
let idx = 0;
let okCount = 0;
const missing = [];
const wikiExtracts = {};

async function worker() {
  while (idx < catalogue.items.length) {
    const current = catalogue.items[idx++];
    try {
      const info = await resolveWikiPage(current);
      wikiExtracts[current.id] = {
        name: current.name,
        wikiTitle: info.title,
        extract: info.extract.slice(0, 2500)
      };

      if (info.imageUrl) {
        const filename = await downloadImage(info.imageUrl, current.id);
        const prev = userState.entries[current.id] || { collected: false, note: '', picture: '' };
        userState.entries[current.id] = {
          ...prev,
          picture: filename
        };
        okCount++;
        if (okCount % 20 === 0) {
          console.log(`Progress: ${okCount}/${catalogue.items.length} images saved...`);
        }
      } else {
        missing.push({ id: current.id, name: current.name, wikiTitle: info.title });
      }
    } catch (err) {
      missing.push({ id: current.id, name: current.name, error: err.message });
    }
  }
}

await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

fs.writeFileSync(USER_STATE_PATH, JSON.stringify(userState, null, 2), 'utf8');
fs.writeFileSync(
  path.join(DATA_DIR, '_wiki_extracts.json'),
  JSON.stringify(wikiExtracts, null, 2),
  'utf8'
);

console.log(`\nDone! Downloaded ${okCount}/${catalogue.items.length} images.`);
console.log(`Missing (${missing.length}):`, missing.map((m) => `${m.id} (${m.name})`).join(', '));
