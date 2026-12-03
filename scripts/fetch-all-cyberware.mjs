import fs from 'node:fs';

const API = 'https://cyberpunk.fandom.com/api.php';
const res = await fetch(
  `${API}?${new URLSearchParams({
    action: 'query',
    format: 'json',
    titles: 'Cyberpunk 2077 Cyberware',
    redirects: '1',
    prop: 'revisions',
    rvprop: 'content',
    rvslots: 'main'
  }).toString()}`,
  { headers: { 'User-Agent': 'CyberpunkCollectiblesTracker/1.0 (personal offline use)' } }
);
const data = await res.json();
const page = Object.values(data.query?.pages || {})[0];
const wt = page?.revisions?.[0]?.slots?.main?.['*'] || '';
console.log('Cyberware page len:', wt.length);
fs.writeFileSync('Y:\\Cyberpunk item list\\data\\_cw_raw.txt', wt, 'utf8');

const headings = wt.split(/\r?\n/).filter((l) => /^={2,3}[^=]/.test(l));
console.log('Headings:', headings.join(' | '));
