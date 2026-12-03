import fs from 'node:fs';
import path from 'node:path';

const API_BASE = 'https://cyberpunk.fandom.com/api.php';

async function fetchWikitext(titles) {
  const url = `${API_BASE}?${new URLSearchParams({
    action: 'query',
    format: 'json',
    titles: titles.join('|'),
    redirects: '1',
    prop: 'revisions',
    rvprop: 'content',
    rvslots: 'main'
  }).toString()}`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'CyberpunkCollectiblesTracker/1.0 (personal offline use)' }
  });
  const data = await res.json();
  const out = {};
  for (const p of Object.values(data.query?.pages || {})) {
    out[p.title] = p.revisions?.[0]?.slots?.main?.['*'] || '';
  }
  return out;
}

const pages = await fetchWikitext([
  'Cyberpunk 2077 Main Jobs',
  'Cyberpunk 2077 Side Jobs',
  'Cyberpunk 2077 Gigs',
  'Cyberpunk 2077: Phantom Liberty',
  'Balatro'
]);

for (const [title, wt] of Object.entries(pages)) {
  console.log(`=== ${title} (len=${wt.length}) ===`);
}

fs.writeFileSync(
  path.resolve('Y:\\Cyberpunk item list\\data\\_missions_raw.json'),
  JSON.stringify(pages, null, 2),
  'utf8'
);
