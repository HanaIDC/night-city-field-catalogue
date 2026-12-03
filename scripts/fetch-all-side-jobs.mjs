import fs from 'node:fs';
import path from 'node:path';

const API = 'https://cyberpunk.fandom.com/api.php';
const HEADERS = { 'User-Agent': 'CyberpunkCollectiblesTracker/1.0 (personal offline use)' };

async function fetchJson(params) {
  const res = await fetch(`${API}?${new URLSearchParams({ format: 'json', ...params }).toString()}`, {
    headers: HEADERS
  });
  return res.json();
}

// Fetch both the full Side Jobs page AND Minor Jobs / category pages
const [pageRes, catSide, catMinor] = await Promise.all([
  fetchJson({
    action: 'query',
    titles: 'Cyberpunk 2077 Side Jobs|Cyberpunk 2077 Minor Jobs',
    redirects: '1',
    prop: 'revisions',
    rvprop: 'content',
    rvslots: 'main'
  }),
  fetchJson({
    action: 'query',
    list: 'categorymembers',
    cmtitle: 'Category:Cyberpunk 2077 Side Jobs',
    cmlimit: '200',
    cmtype: 'page'
  }),
  fetchJson({
    action: 'query',
    list: 'categorymembers',
    cmtitle: 'Category:Cyberpunk 2077 Minor Jobs',
    cmlimit: '200',
    cmtype: 'page'
  })
]);

const pages = {};
for (const p of Object.values(pageRes.query?.pages || {})) {
  pages[p.title] = p.revisions?.[0]?.slots?.main?.['*'] || '';
  console.log('Page:', p.title, 'len:', pages[p.title].length);
}

const sideTitles = (catSide.query?.categorymembers || []).map((x) => x.title);
const minorTitles = (catMinor.query?.categorymembers || []).map((x) => x.title);
console.log('Category Side Jobs:', sideTitles.length, '| Category Minor Jobs:', minorTitles.length);

fs.writeFileSync(
  path.resolve('Y:\\Cyberpunk item list\\data\\_side_minor_raw.json'),
  JSON.stringify({ pages, sideTitles, minorTitles }, null, 2),
  'utf8'
);
