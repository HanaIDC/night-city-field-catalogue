import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.resolve('Y:\\Cyberpunk item list\\data');
const MAPS_DIR = path.join(DATA_DIR, 'maps');
const PICTURES_DIR = path.join(DATA_DIR, 'pictures');
const USER_STATE_PATH = path.join(DATA_DIR, 'user-state.json');

fs.mkdirSync(MAPS_DIR, { recursive: true });
fs.mkdirSync(PICTURES_DIR, { recursive: true });

const API_BASE = 'https://cyberpunk.fandom.com/api.php';
const HEADERS = { 'User-Agent': 'CyberpunkCollectiblesTracker/1.0 (personal offline use)' };

async function fetchJson(params) {
  const url = `${API_BASE}?${new URLSearchParams({ format: 'json', ...params }).toString()}`;
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

// 1. Search Cyberpunk Wiki for a high-resolution Night City map image
const mapSearch = await fetchJson({
  action: 'query',
  list: 'search',
  srnamespace: '6',
  srsearch: 'Night City map Cyberpunk 2077',
  srlimit: '15'
});

const fileTitles = (mapSearch.query?.search || []).map((x) => x.title);
console.log('Map candidate files:', fileTitles.slice(0, 8));

const infoRes = await fetchJson({
  action: 'query',
  titles: fileTitles.join('|'),
  prop: 'imageinfo',
  iiprop: 'url|size|mime'
});

let bestMap = null;
for (const p of Object.values(infoRes.query?.pages || {})) {
  const ii = p.imageinfo?.[0];
  if (!ii) continue;
  if (ii.width >= 1000 && ii.height >= 1000 && /image\/(png|jpeg|webp)/i.test(ii.mime)) {
    if (!bestMap || ii.width * ii.height > bestMap.width * bestMap.height) {
      bestMap = { title: p.title, ...ii };
    }
  }
}

if (bestMap) {
  console.log('Selected Night City map:', bestMap.title, `${bestMap.width}x${bestMap.height}`);
  const imgRes = await fetch(bestMap.url, { headers: HEADERS });
  const buf = Buffer.from(await imgRes.arrayBuffer());
  const ext = bestMap.mime.includes('png') ? '.png' : '.jpg';
  fs.writeFileSync(path.join(MAPS_DIR, `night-city${ext}`), buf);
  fs.writeFileSync(
    path.join(MAPS_DIR, 'map-meta.json'),
    JSON.stringify(
      {
        filename: `night-city${ext}`,
        width: bestMap.width,
        height: bestMap.height,
        sourceTitle: bestMap.title
      },
      null,
      2
    ),
    'utf8'
  );
} else {
  console.log('No >=1000px map found in first search.');
}

// 2. Download images for all 20 Easter Eggs
const EGG_WIKI_TITLES = {
  'ee-balatro-jokers': 'The Fool',
  'ee-ff06b5': 'FF:06:B5',
  'ee-dev-room': 'Kabuki Market',
  'ee-edgerunners': "David's Jacket",
  'ee-blade-runner': 'Advocet Hotel',
  'ee-hideo-kojima': 'Hideyoshi Oshima',
  'ee-death-stranding': 'The Hunt',
  'ee-portal-glados': 'Epistrophy: Coastview',
  'ee-the-office': 'Big in Japan',
  'ee-gta-san-andreas': 'Badlands',
  'ee-mad-max': 'Biotechnica Flats',
  'ee-terminator-2': 'Pacifica (2077)',
  'ee-witcher-3': 'Roach Race',
  'ee-matrix': 'Misty Olszewski',
  'ee-half-life-3': 'Crowbar',
  'ee-batman-murkman': 'Rayfield Caliburn "Murkmobile"',
  'ee-fallout-vault': 'Badlands',
  'ee-dark-souls-bonfire': 'Terra Cognita',
  'ee-indiana-jones': 'Landfill',
  'ee-john-wick': 'EBM Petrochem Stadium'
};

const userState = JSON.parse(fs.readFileSync(USER_STATE_PATH, 'utf8'));
if (!userState.entries) userState.entries = {};

let eggOk = 0;
for (const [id, title] of Object.entries(EGG_WIKI_TITLES)) {
  try {
    const q = await fetchJson({
      action: 'query',
      titles: title,
      redirects: '1',
      prop: 'pageimages',
      piprop: 'thumbnail|original',
      pithumbsize: '640'
    });
    let page = Object.values(q.query?.pages || {})[0];
    let imgUrl = page?.thumbnail?.source || page?.original?.source;

    if (!imgUrl) {
      const sr = await fetchJson({
        action: 'query',
        list: 'search',
        srsearch: `${title} Cyberpunk 2077`,
        srlimit: '3'
      });
      for (const hit of sr.query?.search || []) {
        const q2 = await fetchJson({
          action: 'query',
          titles: hit.title,
          redirects: '1',
          prop: 'pageimages',
          piprop: 'thumbnail|original',
          pithumbsize: '640'
        });
        const p2 = Object.values(q2.query?.pages || {})[0];
        if (p2?.thumbnail?.source || p2?.original?.source) {
          imgUrl = p2.thumbnail?.source || p2.original?.source;
          break;
        }
      }
    }

    if (imgUrl) {
      const r = await fetch(imgUrl, { headers: HEADERS });
      if (r.ok) {
        const ct = (r.headers.get('content-type') || '').toLowerCase();
        const ext = ct.includes('webp') ? '.webp' : ct.includes('jpeg') || ct.includes('jpg') ? '.jpg' : '.png';
        const buf = Buffer.from(await r.arrayBuffer());
        if (buf.length > 500) {
          const filename = `${id}${ext}`;
          fs.writeFileSync(path.join(PICTURES_DIR, filename), buf);
          userState.entries[id] = {
            ...(userState.entries[id] || { collected: false, note: '' }),
            picture: filename
          };
          eggOk++;
        }
      }
    }
  } catch (err) {
    console.warn(`Egg ${id} failed:`, err.message);
  }
}

fs.writeFileSync(USER_STATE_PATH, JSON.stringify(userState, null, 2), 'utf8');
console.log(`Downloaded ${eggOk}/20 Easter Egg images.`);
