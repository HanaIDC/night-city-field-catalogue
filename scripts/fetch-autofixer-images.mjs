import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.resolve('Y:\\Cyberpunk item list\\data');
const ITEMS_PATH = path.join(DATA_DIR, 'items.json');
const PICTURES_DIR = path.join(DATA_DIR, 'pictures');
const API_BASE = 'https://cyberpunk.fandom.com/api.php';

fs.mkdirSync(PICTURES_DIR, { recursive: true });

const catalogue = JSON.parse(fs.readFileSync(ITEMS_PATH, 'utf8'));
const targets = catalogue.items.filter(
  (it) => it.category === 'Vehicles' && it.autofixer
);

const TITLE_OVERRIDES = {
  'autofixer-galena-g240': 'Thorton Galena G240',
  'autofixer-quartz-ec-l-r275': 'Archer Quartz EC-T2 r660',
  'autofixer-colby-c125': 'Thorton Colby C125',
  'autofixer-shion-mz2': 'Mizutani Shion MZ2',
  'autofixer-maimai-p126': 'Makigai MaiMai P126',
  'autofixer-kusanagi-ct-3x': 'Yaiba Kusanagi CT-3X',
  'autofixer-turbo-r-740': 'Quadra Turbo-R 740',
  'autofixer-arch-nazare': 'ARCH Nazaré',
  'autofixer-aerondight-guinevere': 'Rayfield Aerondight "Guinevere"',
  'autofixer-columbus-v340-f': 'Villefort Columbus V340-F Freight',
  'autofixer-emperor-620-ragnar': 'Chevillon Emperor 620 Ragnar',
  'autofixer-type-66-avenger': 'Quadra Type-66 Avenger',
  'autofixer-herrera-outlaw-gts': 'Herrera Outlaw',
  'autofixer-rayfield-caliburn': 'Rayfield Caliburn',
  'autofixer-thrax-388-jefferson': 'Chevillon Thrax 388 Jefferson',
  'autofixer-cortes-v5000-valor': 'Villefort Cortes V5000 Valor',
  'autofixer-alvarado-570-delegate': 'Villefort Alvarado V4F 570 Delegate',
  'autofixer-brennan-apollo': 'Brennan Apollo',
  'autofixer-supron-fs3': 'Mahir Supron FS3',
  'autofixer-colby-cx410-butte': 'Thorton Colby CX410 Butte',
  'autofixer-mackinaw-mtl1': 'Thorton Mackinaw MTL1',
  'autofixer-galena-gecko': 'Thorton Galena "Gecko"',
  'autofixer-colby-little-mule': 'Thorton Colby "Little Mule"',
  'autofixer-type-66-javelina': 'Quadra Type-66 "Javelina"',
  'autofixer-brennan-apollo-650-s': 'Brennan Apollo 650-S',
  'autofixer-arch-nazare-kobold': 'ARCH Nazaré "Kobold"',
  'autofixer-arch-nazare-racer': 'ARCH Nazaré "Racer"',
  'autofixer-kusanagi-akashita': 'Yaiba Kusanagi "Akashita"',
  'autofixer-kusanagi-peacekeeper': 'Yaiba Kusanagi "Peacekeeper"',
  'autofixer-legatus-450-aquila': 'Chevillon Legatus 450 Aquila',
  'autofixer-yaiba-muramasa': 'Yaiba ASM-R250 Muramasa',
  'autofixer-colby-barghest': 'Thorton Colby BARGHEST',
  'autofixer-tanishi-kuma': 'Makigai Tanishi "Kuma"',
  'autofixer-deleon-vindicator': 'Villefort Deleon "Vindicator"',
  'autofixer-alvarado-herman': 'Villefort Alvarado V4FH 570 Herman',
  'autofixer-merrimac-warlock': 'Thorton Merrimac "Warlock"',
  'autofixer-colby-vulture': 'Thorton Colby "Vulture"',
  'autofixer-galena-locust': 'Thorton Galena "Locust"',
  'autofixer-quartz-specter': 'Archer Quartz "Specter"',
  'autofixer-shion-samum': 'Mizutani Shion "Samum"',
  'autofixer-quartz-sidewinder': 'Archer Quartz "Sidewinder"',
  'autofixer-supron-trailbruiser': 'Mahir Supron "Trailbruiser"',
  'autofixer-type-66-wingate': 'Quadra Type-66 "Wingate"',
  'autofixer-sport-r-7-chiaroscuro': 'Quadra Sport R-7 "Chiaroscuro"',
  'autofixer-herrera-riptide-terrier': 'Herrera Riptide "Terrier"',
  'autofixer-militech-hellhound': 'Militech Hellhound'
};

const existingFiles = new Set(fs.readdirSync(PICTURES_DIR));
function hasExistingPic(id) {
  for (const ext of ['.webp', '.png', '.jpg', '.jpeg']) {
    if (existingFiles.has(`${id}${ext}`)) return `${id}${ext}`;
  }
  return null;
}

async function fetchJson(params) {
  const url = `${API_BASE}?${new URLSearchParams({ format: 'json', ...params }).toString()}`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'CyberpunkCollectiblesTracker/1.0 (personal offline use)' }
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function getImageForTitle(title) {
  const data = await fetchJson({
    action: 'query',
    titles: title,
    redirects: '1',
    prop: 'pageimages',
    piprop: 'thumbnail|original',
    pithumbsize: '900'
  });
  const pages = data?.query?.pages || {};
  const page = Object.values(pages)[0];
  if (!page || page.missing !== undefined) return null;
  const imgUrl = page.thumbnail?.source || page.original?.source || null;
  return { title: page.title, imgUrl };
}

async function searchWikiTitle(query) {
  const data = await fetchJson({
    action: 'query',
    list: 'search',
    srsearch: query,
    srlimit: '3'
  });
  const hits = data?.query?.search || [];
  for (const h of hits) {
    const res = await getImageForTitle(h.title);
    if (res?.imgUrl) return res;
  }
  return null;
}

function extFromContentType(ct, url) {
  if (ct.includes('webp') || /\.webp(\?|$)/i.test(url)) return '.webp';
  if (ct.includes('png') || /\.png(\?|$)/i.test(url)) return '.png';
  if (ct.includes('jpeg') || ct.includes('jpg') || /\.jpe?g(\?|$)/i.test(url)) return '.jpg';
  return '.webp';
}

async function downloadItem(item) {
  const existing = hasExistingPic(item.id);
  if (existing) return { id: item.id, status: 'skip', file: existing };

  const preferred = TITLE_OVERRIDES[item.id] || item.name;
  let found = await getImageForTitle(preferred);
  if (!found?.imgUrl) {
    found = await searchWikiTitle(preferred);
  }
  if (!found?.imgUrl && preferred !== item.name) {
    found = await searchWikiTitle(item.name);
  }
  if (!found?.imgUrl) {
    return { id: item.id, name: item.name, status: 'missing' };
  }

  const res = await fetch(found.imgUrl, {
    headers: { 'User-Agent': 'CyberpunkCollectiblesTracker/1.0 (personal offline use)' }
  });
  if (!res.ok) {
    return { id: item.id, name: item.name, status: `http-${res.status}` };
  }
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  const ext = extFromContentType(ct, found.imgUrl);
  const buf = Buffer.from(await res.arrayBuffer());
  const filename = `${item.id}${ext}`;
  fs.writeFileSync(path.join(PICTURES_DIR, filename), buf);
  return { id: item.id, status: 'ok', file: filename, wiki: found.title };
}

async function run() {
  const results = [];
  const CONCURRENCY = 5;
  for (let i = 0; i < targets.length; i += CONCURRENCY) {
    const chunk = targets.slice(i, i + CONCURRENCY);
    const chunkRes = await Promise.all(
      chunk.map((item) =>
        downloadItem(item).catch((err) => ({
          id: item.id,
          name: item.name,
          status: `error:${err.message}`
        }))
      )
    );
    results.push(...chunkRes);
  }

  const ok = results.filter((r) => r.status === 'ok');
  const skip = results.filter((r) => r.status === 'skip');
  const failed = results.filter((r) => r.status !== 'ok' && r.status !== 'skip');
  console.log(`Done! Downloaded: ${ok.length}, Already existed: ${skip.length}, Failed: ${failed.length}`);
  if (failed.length > 0) {
    console.log('Failed items:', JSON.stringify(failed, null, 2));
  }
}

run();
